import { supabase } from '../config/supabase.js';

export async function fetchRequiredCourses(courseTitles) {
  if (!courseTitles || !courseTitles.length) {
    return { courses: [], error: null };
  }

  const { data, error } = await supabase
    .from('Courses')
    .select('*')
    .in('title', courseTitles);

  if (error) {
    console.error('Error fetching courses:', error);
    return { courses: [], error };
  }

  console.log(`Requested courses: ${courseTitles.length}`);
  console.log(`Found courses in DB: ${data.length}`);

  return { courses: data, error: null };
}
