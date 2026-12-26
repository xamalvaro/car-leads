/** Whether someone can sign in with this email. It is also a document's ID, so no slash. */
export function isSignInEmail(email: string): boolean {
  return /^[^\s@/]+@[^\s@/]+$/.test(email) && email.length <= 254;
}
