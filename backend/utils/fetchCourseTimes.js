import { supabase } from '../config/supabase.js';

export async function fetchCourseTimes(courseCodes) {
  if (!courseCodes || courseCodes.length === 0) {
    return {};
  }

  const { data, error } = await supabase
    .from('Class_Times')
    .select(`
      section_id,
      day_of_week,
      start_time,
      end_time,
      section:Class_Sections!inner(course_id)
    `)
    .in('section.course_id', courseCodes);

  if (error) {
    console.error("Error fetching class times:", error);
    return {};
  }

  const courseTimesMap = {};

  data.forEach(row => {
    const course_code = row.section.course_id;
    if (!courseTimesMap[course_code]) {
      courseTimesMap[course_code] = [];
    }

    courseTimesMap[course_code].push({
      day_of_week: row.day_of_week,
      start: row.start_time,
      end: row.end_time
    });
  });

  return courseTimesMap;
}
