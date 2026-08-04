// Anonymous student identity for behavior logging.
// The site is login-free for now; each browser gets a stable unique id so
// behavior events can be grouped per student in Firestore. When real login is
// added later, replace this with the authenticated student id.
const KEY = "sapiens_student_id";

export function getStudentId() {
  let id = localStorage.getItem(KEY);
  if (!id) {
    const rand =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
        : Math.random().toString(36).slice(2, 14);
    id = `anon_${rand}`;
    localStorage.setItem(KEY, id);
  }
  return id;
}
