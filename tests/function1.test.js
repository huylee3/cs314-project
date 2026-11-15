import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getWelcomeMessage } from '../src/function1.js';

describe('getWelcomeMessage', () => {
    it('returns a personalized greeting when a name is provided', () => {
        assert.equal(getWelcomeMessage('Kyle'), 'Welcome to ChocAn, Kyle!');
    });

    it('trims extra whitespace around the name', () => {
        assert.equal(getWelcomeMessage(' Kyle '), 'Welcome to ChocAn, Kyle!');
    });

    it('defaults to "Member" when input is empty or whitespace', () => {
        assert.equal(getWelcomeMessage(''), 'Welcome to ChocAn, Member!');
        assert.equal(getWelcomeMessage('  '), 'Welcome to ChocAn, Member!');
    });
});