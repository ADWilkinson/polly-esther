const told = document.querySelector('#told');
document.querySelector('#whisper').addEventListener('submit', async event => {
  event.preventDefault();
  const answer = await fetch('/wish', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: document.querySelector('#text').value }) });
  const { error } = await answer.json();
  told.textContent = error ?? 'She heard you. She is pretending she did not.';
});
