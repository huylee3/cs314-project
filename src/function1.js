export function getWelcomeMessage(memberName) {
  const cleanName = typeof memberName === 'string' ? memberName.trim() : '';
  const displayName = cleanName || 'Member';
  return `Welcome to ChocAn, ${displayName}!`;
}
