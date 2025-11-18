export function timesOverlap(a, b) {
  const daysA = a.day_of_week.split('/');
  const daysB = b.day_of_week.split('/');

  const sameDay = daysA.some(day => daysB.includes(day));
  if (!sameDay) return false;

  return a.start < b.end && b.start < a.end;
}

export function courseConflicts(course, semester, courseTimesMap) {
  const courseTimes = courseTimesMap[course.course_code] || [];

  for (let existing of semester.courses) {
    const existingTimes = courseTimesMap[existing.course_code] || [];

    for (let ct of courseTimes) {
      for (let et of existingTimes) {
        if (timesOverlap(ct, et)) {
          return true;
        }
      }
    }
  }

  return false;
}
