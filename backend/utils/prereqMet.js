export function prereqMet(course, completed, semester) {
  if (!course.Prerequisites || course.Prerequisites === 'NULL') return true;
  if (course.Prerequisites === 'FINAL SEMESTER' && semester.number === 8) return true;

  return completed.some(c => c.course_code === course.Prerequisites);
}
