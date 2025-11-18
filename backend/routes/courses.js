import express from 'express';
import * as planner from '../utils/index.js';

const router = express.Router();

// Main route function
router.post('/generate', async (req, res) => {
  try {
    
    // Receive request from frontend
    const { major } = req.body;
    const degreeCode = planner.mapMajorToDegreeCode(major);
    if (!degreeCode) {
      return res.status(400).json({
        success: false,
        error: 'Make sure to select a valid major of interest'
      });
    }

    // Generate list of required courses using degree code
    let reqCourses;
      try {
        reqCourses = planner.generateRequiredCourses(degreeCode);
      } catch (err) {
        return res.status(404).json({
          success: false,
          error: err.message
        });
      }

    // Fetch required courses from supabase
    let requiredCourses, error;
    ({ courses: requiredCourses, error } = await planner.fetchRequiredCourses(reqCourses));

    if (error) {
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch required courses from database'
      });
    }

    // Build prerequisite tree and course priority map
    const prereqMap = planner.buildPrerequisiteMap(requiredCourses);
    const priorityMap = planner.calculateCoursePriority(prereqMap);

    // Assign priority heuristic to courses
    requiredCourses.forEach(course => {
      course.priority = priorityMap[course.title] || 0;
    });

    // Create 8 semester objects
    const semesters = Array.from({ length: 8 }, (_, i) => ({
      number: i + 1,
      year: ['Freshman', 'Freshman', 'Sophomore', 'Sophomore', 'Junior', 'Junior', 'Senior', 'Senior'][i],
      season: i % 2 === 0 ? 'Fall' : 'Spring',
      courses: [],
      totalCredits: 0
    }));

    // Course scheduling algorithm
    let completed = [];
    let inProgress = [];
    let remainingCourses = [...requiredCourses];
    const allCourseCodes = requiredCourses.map(c => c.course_code);
    const courseTimesMap = await planner.fetchCourseTimes(allCourseCodes);

    for (let semester of semesters) {
      completed.push(...inProgress);
      inProgress = [];

      const schedulableCourses = remainingCourses.filter(course => planner.prereqMet(course, completed, semester));

      if (schedulableCourses.length === 0) {
        console.log(`Semester ${semester.number}: no courses can be scheduled this semester (prereqs or credits)`);
        continue;
      }

      const pGroups = {};
      for (let course of schedulableCourses) {
        if (!pGroups[course.priority]) pGroups[course.priority] = [];
        pGroups[course.priority].push(course);
      }

      const sortedPGroups = Object.keys(pGroups)
        .map(Number)
        .sort((a, b) => b - a);

      for (let priority of sortedPGroups) {
        const tierCourses = pGroups[priority];
        const remainingCredits = 16 - semester.totalCredits;

        const availCourses = tierCourses
          .filter(c => c.credits <= remainingCredits)
          .filter(c => ~planner.courseConflicts(c, semester, courseTimesMap));

        let coursesToAdd;
        const totalAvailCredits = availCourses.reduce((sum, c) => sum + c.credits, 0);

        if (totalAvailCredits <= remainingCredits) {
          coursesToAdd = availCourses;
        } else {
          coursesToAdd = planner.bestCreditSubset(availCourses, remainingCredits);
        }

        for (let course of coursesToAdd) {
          semester.courses.push(course);
          semester.totalCredits += course.credits;
          inProgress.push(course);

          const idx = remainingCourses.indexOf(course);
          if (idx > -1) remainingCourses.splice(idx, 1);

        }
      }
      if (semester.totalCredits < 12) {
        const underfillCourses = remainingCourses
          .filter(c => planner.prereqMet(c, completed, semester))
          .filter(c => ~planner.courseConflicts(c, semester, courseTimesMap));

        for (let course of underfillCourses) {
          if (semester.totalCredits >= 12) break;
          semester.courses.push(course);
          semester.totalCredits += course.credits;
          inProgress.push(course);

          const idx = remainingCourses.indexOf(course);
          if (idx > -1) remainingCourses.splice(idx, 1);
        }
      }
    }

    // Format semesters 
    const formatSemesters = semesters.map(sem => ({
      ...sem,
      courses: sem.courses.map(course => ({
        code: course.course_code,
        name: course.title,
        credits: course.credits,
        profRating: "",
        type: 'Major'
      }))
    }));

    // Map professor ratings to courses
    const allScheduledCourses = formatSemesters.flatMap(sem => sem.courses);
    const coursesWithRatings = await planner.attachCourseRatings(allScheduledCourses);
    
    let idx = 0;
    formatSemesters.forEach(sem => {
      sem.courses = sem.courses.map(course => coursesWithRatings[idx++]);
    });

    formatSemesters.forEach(sem => {
      console.log(`Semester ${sem.number} (${sem.year} ${sem.season}):`);
      sem.courses.forEach(course => {
        console.log(` - ${course.code}`);
      });
    });

    // Send json to frontend
    res.json({
      success: true,
      data: {
        semesters: formatSemesters,
        totalCredits: formatSemesters.reduce((sum, sem) => sum + sem.totalCredits, 0),
        totalCourses: formatSemesters.reduce((sum, sem) => sum + sem.courses.length, 0)
      }
    });

  } catch (err) {
    console.error('Server error:', err);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

export default router;