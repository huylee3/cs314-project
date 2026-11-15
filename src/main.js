import { getWelcomeMessage } from './function1.js';

const nameInput = document.querySelector('#member-input');
const button = document.querySelector('#action-btn');
const output = document.querySelector('#display-text');

button.addEventListener('click', () => {
  const enteredName = nameInput.value;
  output.textContent = getWelcomeMessage(enteredName);
});