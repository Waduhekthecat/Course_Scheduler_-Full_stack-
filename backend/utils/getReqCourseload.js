import { readDegreePlan } from './index.js';

export function generateRequiredCourses(degreeCode) {
  const majorCourses = readDegreePlan(degreeCode);
  if (!majorCourses) {
    throw new Error(`Degree plan not found for ${degreeCode}`);
  }

  const genMath = ["'Precalculus'", "'College Algebra'", "'Calculus 1'"];
  const genSoc = ["'Criminal Justice'", "'Psychology 1'", "'Sociology'"];
  const genArt = ["'Introduction to Music'", "'Introduction to Dance'", "'Introduction to Fine Art'"];
  const genSci = ["'Physics 1 + Lab'", "'General Chemistry I + Lab'", "'Biology 1 + Lab'"];

  let reqMath = 1;
  let reqSoc = 1;
  let reqArt = 1;
  let reqSci = 2;

  const genElectives = [];

  // Special rules based on degree code
  if (['CSCI', 'MATH', 'GEOG'].includes(degreeCode)) {
    genElectives.push("'Calculus 1'");
    reqMath = Math.max(0, reqMath - 1);
  }

  if (['GEOG', 'CSCI'].includes(degreeCode)) {
    genElectives.push("'General Chemistry I + Lab'");
    reqSci = Math.max(0, reqSci - 1);
  }

  // Random course picker helper
  function pickRandomCourse(courses) {
    return courses[Math.floor(Math.random() * courses.length)];
  }

  // Add remaining required courses randomly
  while (reqMath > 0) {
    const course = pickRandomCourse(genMath);
    if (!genElectives.includes(course)) {
      genElectives.push(course);
      reqMath--;
    }
  }

  while (reqSoc > 0) {
    const course = pickRandomCourse(genSoc);
    if (!genElectives.includes(course)) {
      genElectives.push(course);
      reqSoc--;
    }
  }

  while (reqArt > 0) {
    const course = pickRandomCourse(genArt);
    if (!genElectives.includes(course)) {
      genElectives.push(course);
      reqArt--;
    }
  }

  while (reqSci > 0) {
    const course = pickRandomCourse(genSci);
    if (!genElectives.includes(course)) {
      genElectives.push(course);
      reqSci--;
    }
  }

  const genEduCourses = readDegreePlan('GENERAL');
  if (!genEduCourses) {
    throw new Error('General Education courses not found');
  }

  const reqCourses = [...genElectives, ...genEduCourses, ...majorCourses].map(c =>
    c.replace(/^'+|'+$/g, '')
  );

  return reqCourses;
}
