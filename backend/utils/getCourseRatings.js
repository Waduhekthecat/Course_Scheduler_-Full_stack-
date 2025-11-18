import { supabase } from '../config/supabase.js';

/**
 * Fetch instructor ratings for a list of scheduled courses.
 * @param {Array} scheduledCourses - Array of course objects with a `code` property
 * @returns {Array} courses with `profRating` assigned
 */
export async function attachCourseRatings(scheduledCourses) {
  if (!Array.isArray(scheduledCourses) || scheduledCourses.length === 0) return scheduledCourses;

  const courseCodes = scheduledCourses.map(c => c.code);

  const { data: sectionData, error } = await supabase
    .from('Class_Sections')
    .select(`
      course_id,
      instructor:Instructors!inner(rating)
    `)
    .in('course_id', courseCodes);

  if (error) {
    console.error('Error fetching ratings:', error);
    // Assign null to all profRating if fetch fails
    return scheduledCourses.map(c => ({ ...c, profRating: null }));
  }

  // Build a map of course_id -> rating
  const ratingMap = {};
  sectionData.forEach(s => {
    if (!ratingMap[s.course_id]) ratingMap[s.course_id] = s.instructor.rating;
  });

  // Attach ratings to the courses
  return scheduledCourses.map(c => ({
    ...c,
    profRating: ratingMap[c.code] || null
  }));
}
