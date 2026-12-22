// "Ask about Yash" chat box under the hero robot
(function () {
    // Address of the Cloudflare Worker that answers the questions
    const CHAT_ENDPOINT = 'https://yash-chat.yash-kathrani768.workers.dev/';

    const visual = document.querySelector('.hero-visual');
    const chat = document.getElementById('heroChat');
    if (!visual || !chat || !CHAT_ENDPOINT) return;

    const panel = document.getElementById('chatPanel');
    const log = document.getElementById('chatLog');
    const form = document.getElementById('chatForm');
    const input = document.getElementById('chatInput');
    const send = form.querySelector('button');
    const history = [];
    let busy = false;

    chat.hidden = false;

    // The robot makes way for the conversation
    function open() {
        visual.classList.add('chatting');
        panel.inert = false;
    }

    function close() {
        visual.classList.remove('chatting');
        panel.inert = true;
    }

    // Plain text only; web and email addresses become links
    function fill(node, text) {
        node.textContent = '';
        const pattern = /(https?:\/\/[^\s()]+[^\s().,!?;:]|[\w.+-]+@[\w-]+(\.[\w-]+)+)/g;
        let last = 0;
        let match;
        while ((match = pattern.exec(text))) {
            node.append(text.slice(last, match.index));
            const link = document.createElement('a');
            const value = match[0];
            link.href = value.startsWith('http') ? value : 'mailto:' + value;
            link.textContent = value;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            node.append(link);
            last = match.index + value.length;
        }
        node.append(text.slice(last));
    }

    function addMessage(who, text) {
        const node = document.createElement('p');
        node.className = 'chat-msg chat-' + who;
        fill(node, text);
        log.append(node);
        log.scrollTop = log.scrollHeight;
        return node;
    }

    async function ask(question) {
        if (busy || !question) return;
        busy = true;
        send.disabled = true;
        open();
        input.value = '';
        addMessage('user', question);
        history.push({ role: 'user', content: question });
        const pending = addMessage('bot', 'Thinking...');

        try {
            const res = await fetch(CHAT_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages: history.slice(-5) })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            fill(pending, data.answer);
            history.push({ role: 'assistant', content: data.answer });
        } catch (err) {
            history.pop();
            const known = err.message && !(err instanceof TypeError) && !(err instanceof SyntaxError);
            fill(pending, known ? err.message : 'Could not reach the assistant. Please try again.');
        }

        log.scrollTop = log.scrollHeight;
        busy = false;
        send.disabled = false;
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        ask(input.value.trim());
    });

    input.addEventListener('input', function () {
        if (input.value) open();
        else if (!history.length && !busy) close();
    });

    // Clicking back into the box reopens an earlier conversation
    function reopen() {
        if (history.length) open();
    }
    input.addEventListener('focus', reopen);
    input.addEventListener('click', reopen);

    input.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') close();
    });

    document.getElementById('chatClose').addEventListener('click', close);

    chat.querySelectorAll('.chat-suggestion').forEach(function (button) {
        button.addEventListener('click', function () {
            ask(button.textContent);
        });
    });
})();
