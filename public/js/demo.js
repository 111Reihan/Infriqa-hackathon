(() => {
  const form = document.querySelector('#chatForm');
  const input = document.querySelector('#question');
  const conversation = document.querySelector('#conversation');
  const reset = document.querySelector('#reset');
  const answers = [
    { keys: ['design', 'coding', 'code', 'creative'], text: 'Your mix of visual thinking and coding points toward product design, front-end development, or UX engineering. Try a small project: redesign a page, build it, then ask 3 people to test it. That will help you learn which part you enjoy most.' },
    { keys: ['ai', 'start', 'beginner', 'learn'], text: 'Start with Python fundamentals, then build a tiny project that uses a public dataset. Orbit would first check your starting skills, then shape a weekly plan around your available study time.' },
    { keys: ['portfolio', 'project', 'projects'], text: 'Build 2–3 small projects that show how you think: explain the problem, your choices, and what you learned. Orbit can turn roadmap tasks into portfolio entries as you complete them.' },
  ];
  function append(role, text, extra = '') {
    const row = document.createElement('div');
    row.className = `message ${role}${extra}`;
    if (role === 'assistant') {
      const icon = document.createElement('span'); icon.className = 'agent-icon'; icon.setAttribute('aria-hidden', 'true'); icon.textContent = '✦'; row.append(icon);
    }
    const bubble = document.createElement('p'); bubble.textContent = text; row.append(bubble); conversation.append(row); conversation.scrollTop = conversation.scrollHeight;
    return row;
  }
  let busy = false;
  async function ask(text) {
    const question = String(text || '').trim().slice(0, 240);
    if (!question || busy) return;
    busy = true; input.value = ''; input.disabled = true; form.querySelector('button').disabled = true;
    append('user', question);
    const waiting = append('assistant', 'Thinking through your interests', ' thinking');
    const dots = document.createElement('span'); dots.className = 'dots'; dots.setAttribute('aria-hidden', 'true'); dots.textContent = ' ···'; waiting.querySelector('p').append(dots);
    await new Promise((resolve) => setTimeout(resolve, 850));
    waiting.remove();
    const q = question.toLowerCase();
    const result = answers.find((item) => item.keys.some((key) => q.includes(key)));
    append('assistant', result?.text || 'A helpful first step is to choose one role that interests you, then compare its skills with what you already know. Try one of the sample prompts for a more specific walkthrough.');
    busy = false; input.disabled = false; form.querySelector('button').disabled = false; input.focus();
  }
  form.addEventListener('submit', (event) => { event.preventDefault(); ask(input.value); });
  document.querySelectorAll('[data-prompt]').forEach((button) => button.addEventListener('click', () => ask(button.dataset.prompt)));
  reset.addEventListener('click', () => { conversation.replaceChildren(); append('assistant', 'Hi! Tell me what you enjoy, and I’ll show you how Orbit turns that into a practical next step.'); input.value = ''; });
})();
