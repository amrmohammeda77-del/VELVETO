import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Firestore Security Rules — Dirty Dozen & Eight Pillars Audit', () => {
  const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
  const blueprintText = fs.readFileSync(
    path.resolve(process.cwd(), 'firebase-blueprint.json'),
    'utf8',
  );
  const blueprint = JSON.parse(blueprintText) as {
    firestore: Record<string, unknown>;
  };

  it('Enforces rules_version 2 and global default-deny safety net', () => {
    expect(rulesText).toContain("rules_version = '2';");
    expect(rulesText).toContain('match /{document=**} {\n      allow read, write: if false;\n    }');
  });

  it('Covers every single collection declared in firebase-blueprint.json', () => {
    const collections = Object.keys(blueprint.firestore).map((p) => p.split('/')[1]);
    for (const col of new Set(collections)) {
      expect(rulesText).toContain(`match /${col}/`);
    }
  });

  it('Blocks email spoofing without email_verified == true and blocks client role self-escalation', () => {
    expect(rulesText).toContain('request.auth.token.email_verified == true');
    expect(rulesText).toContain("data.role == 'customer'");
    expect(rulesText).toContain('incoming().role == existing().role');
  });

  it('Isolates PII (users, addresses, carts, wishlists, orders) and forbids blanket signed-in list reads', () => {
    expect(rulesText).not.toMatch(/allow list:\s*if isSignedIn\(\);/);
    expect(rulesText).toContain('allow list: if isAdmin() || (isSignedIn() && resource.data.userId == request.auth.uid);');
  });

  it('Prevents review pre-approval or verifiedPurchase forgery and enforces isValidId()', () => {
    expect(rulesText).toContain('incoming().approved == false');
    expect(rulesText).toContain('incoming().verifiedPurchase == false');
    expect(rulesText).toContain("id.matches('^[a-zA-Z0-9_\\\\-]+$')");
  });
});
