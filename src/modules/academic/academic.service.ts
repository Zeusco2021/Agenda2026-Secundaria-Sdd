import { AppDataSource } from '../../config/database';
import { Student } from '../../models/Student';
import { Parent } from '../../models/Parent';
import { Teacher } from '../../models/Teacher';
import { Subject } from '../../models/Subject';
import { Course } from '../../models/Course';
import { StudentParent, RelationshipType } from '../../models/StudentParent';
import { SubjectCourse } from '../../models/SubjectCourse';

export interface ParentInfo {
  id: string;
  fullName: string;
  relationshipType: RelationshipType;
  email: string;
  phone?: string;
}

export interface StudentInfo {
  id: string;
  fullName: string;
  courseId: string;
  courseName: string;
  parents: ParentInfo[];
}

export interface CourseInfo {
  id: string;
  name: string;
  grade: string;
  section: string;
}

export interface SubjectInfo {
  id: string;
  name: string;
  teacherId: string;
  teacherName: string;
  courses: CourseInfo[];
}

export interface TeacherInfo {
  id: string;
  fullName: string;
  email: string;
  subjects: SubjectInfo[];
}

export class AcademicService {
  private studentRepository = AppDataSource.getRepository(Student);
  private parentRepository = AppDataSource.getRepository(Parent);
  private teacherRepository = AppDataSource.getRepository(Teacher);
  private subjectRepository = AppDataSource.getRepository(Subject);
  private courseRepository = AppDataSource.getRepository(Course);
  private studentParentRepository = AppDataSource.getRepository(StudentParent);
  private subjectCourseRepository = AppDataSource.getRepository(SubjectCourse);

  /**
   * Get student information with parents
   */
  async getStudent(studentId: string): Promise<StudentInfo | null> {
    const student = await this.studentRepository.findOne({
      where: { id: studentId },
      relations: ['course', 'studentParents', 'studentParents.parent']
    });

    if (!student) {
      return null;
    }

    const parents: ParentInfo[] = student.studentParents.map(sp => ({
      id: sp.parent.id,
      fullName: sp.parent.fullName,
      relationshipType: sp.relationshipType,
      email: sp.parent.email,
      phone: sp.parent.phone || undefined
    }));

    return {
      id: student.id,
      fullName: student.fullName,
      courseId: student.courseId,
      courseName: student.course.name,
      parents
    };
  }

  /**
   * Get parent information
   */
  async getParent(parentId: string): Promise<ParentInfo | null> {
    const parent = await this.parentRepository.findOne({
      where: { id: parentId }
    });

    if (!parent) {
      return null;
    }

    return {
      id: parent.id,
      fullName: parent.fullName,
      relationshipType: RelationshipType.OTHER, // Default, actual relationship is per student
      email: parent.email,
      phone: parent.phone || undefined
    };
  }

  /**
   * Get teacher information with subjects
   */
  async getTeacher(teacherId: string): Promise<TeacherInfo | null> {
    const teacher = await this.teacherRepository.findOne({
      where: { id: teacherId },
      relations: ['subjects', 'subjects.subjectCourses', 'subjects.subjectCourses.course']
    });

    if (!teacher) {
      return null;
    }

    const subjects: SubjectInfo[] = teacher.subjects.map(subject => ({
      id: subject.id,
      name: subject.name,
      teacherId: teacher.id,
      teacherName: teacher.fullName,
      courses: subject.subjectCourses.map(sc => ({
        id: sc.course.id,
        name: sc.course.name,
        grade: sc.course.grade,
        section: sc.course.section
      }))
    }));

    return {
      id: teacher.id,
      fullName: teacher.fullName,
      email: teacher.email,
      subjects
    };
  }

  /**
   * Get subject information with courses
   */
  async getSubject(subjectId: string): Promise<SubjectInfo | null> {
    const subject = await this.subjectRepository.findOne({
      where: { id: subjectId },
      relations: ['teacher', 'subjectCourses', 'subjectCourses.course']
    });

    if (!subject) {
      return null;
    }

    const courses: CourseInfo[] = subject.subjectCourses.map(sc => ({
      id: sc.course.id,
      name: sc.course.name,
      grade: sc.course.grade,
      section: sc.course.section
    }));

    return {
      id: subject.id,
      name: subject.name,
      teacherId: subject.teacherId,
      teacherName: subject.teacher.fullName,
      courses
    };
  }

  /**
   * Get course information
   */
  async getCourse(courseId: string): Promise<CourseInfo | null> {
    const course = await this.courseRepository.findOne({
      where: { id: courseId }
    });

    if (!course) {
      return null;
    }

    return {
      id: course.id,
      name: course.name,
      grade: course.grade,
      section: course.section
    };
  }

  /**
   * Get parents by student
   */
  async getParentsByStudent(studentId: string): Promise<ParentInfo[]> {
    const studentParents = await this.studentParentRepository.find({
      where: { studentId },
      relations: ['parent']
    });

    return studentParents.map(sp => ({
      id: sp.parent.id,
      fullName: sp.parent.fullName,
      relationshipType: sp.relationshipType,
      email: sp.parent.email,
      phone: sp.parent.phone || undefined
    }));
  }

  /**
   * Get subjects by teacher
   */
  async getSubjectsByTeacher(teacherId: string): Promise<SubjectInfo[]> {
    const subjects = await this.subjectRepository.find({
      where: { teacherId },
      relations: ['teacher', 'subjectCourses', 'subjectCourses.course']
    });

    return subjects.map(subject => ({
      id: subject.id,
      name: subject.name,
      teacherId: subject.teacherId,
      teacherName: subject.teacher.fullName,
      courses: subject.subjectCourses.map(sc => ({
        id: sc.course.id,
        name: sc.course.name,
        grade: sc.course.grade,
        section: sc.course.section
      }))
    }));
  }

  /**
   * Get courses by teacher (all courses from all subjects)
   */
  async getCoursesByTeacher(teacherId: string): Promise<CourseInfo[]> {
    const subjects = await this.subjectRepository.find({
      where: { teacherId },
      relations: ['subjectCourses', 'subjectCourses.course']
    });

    // Collect unique courses
    const courseMap = new Map<string, CourseInfo>();
    
    for (const subject of subjects) {
      for (const sc of subject.subjectCourses) {
        if (!courseMap.has(sc.course.id)) {
          courseMap.set(sc.course.id, {
            id: sc.course.id,
            name: sc.course.name,
            grade: sc.course.grade,
            section: sc.course.section
          });
        }
      }
    }

    return Array.from(courseMap.values());
  }

  /**
   * Get students by teacher with optional filters
   */
  async getStudentsByTeacher(
    teacherId: string,
    subjectId?: string,
    courseId?: string
  ): Promise<StudentInfo[]> {
    // First, get the courses that match the criteria
    let validCourseIds: string[] = [];

    if (subjectId && courseId) {
      // Filter by both subject and course
      const subjectCourse = await this.subjectCourseRepository.findOne({
        where: { subjectId, courseId },
        relations: ['subject']
      });

      if (!subjectCourse || subjectCourse.subject.teacherId !== teacherId) {
        return [];
      }

      validCourseIds = [courseId];
    } else if (subjectId) {
      // Filter by subject only
      const subject = await this.subjectRepository.findOne({
        where: { id: subjectId, teacherId },
        relations: ['subjectCourses']
      });

      if (!subject) {
        return [];
      }

      validCourseIds = subject.subjectCourses.map(sc => sc.courseId);
    } else if (courseId) {
      // Filter by course only - verify teacher teaches this course
      const subjectCourses = await this.subjectCourseRepository.find({
        where: { courseId },
        relations: ['subject']
      });

      const teacherSubjectCourse = subjectCourses.find(
        sc => sc.subject.teacherId === teacherId
      );

      if (!teacherSubjectCourse) {
        return [];
      }

      validCourseIds = [courseId];
    } else {
      // No filters - get all courses for this teacher
      const courses = await this.getCoursesByTeacher(teacherId);
      validCourseIds = courses.map(c => c.id);
    }

    if (validCourseIds.length === 0) {
      return [];
    }

    // Get students in these courses
    const students = await this.studentRepository
      .createQueryBuilder('student')
      .leftJoinAndSelect('student.course', 'course')
      .leftJoinAndSelect('student.studentParents', 'studentParents')
      .leftJoinAndSelect('studentParents.parent', 'parent')
      .where('student.courseId IN (:...courseIds)', { courseIds: validCourseIds })
      .getMany();

    return students.map(student => ({
      id: student.id,
      fullName: student.fullName,
      courseId: student.courseId,
      courseName: student.course.name,
      parents: student.studentParents.map(sp => ({
        id: sp.parent.id,
        fullName: sp.parent.fullName,
        relationshipType: sp.relationshipType,
        email: sp.parent.email,
        phone: sp.parent.phone || undefined
      }))
    }));
  }

  /**
   * Get subjects by student (subjects associated with the student's course)
   */
  async getSubjectsByStudent(studentId: string): Promise<SubjectInfo[]> {
    const student = await this.studentRepository.findOne({
      where: { id: studentId }
    });

    if (!student) {
      return [];
    }

    // Get all subjects associated with the student's course
    const subjectCourses = await this.subjectCourseRepository.find({
      where: { courseId: student.courseId },
      relations: ['subject', 'subject.teacher', 'course']
    });

    // Map to SubjectInfo, including all courses for each subject
    const subjectMap = new Map<string, SubjectInfo>();

    for (const sc of subjectCourses) {
      if (!subjectMap.has(sc.subject.id)) {
        // Get all courses for this subject
        const allSubjectCourses = await this.subjectCourseRepository.find({
          where: { subjectId: sc.subject.id },
          relations: ['course']
        });

        subjectMap.set(sc.subject.id, {
          id: sc.subject.id,
          name: sc.subject.name,
          teacherId: sc.subject.teacherId,
          teacherName: sc.subject.teacher.fullName,
          courses: allSubjectCourses.map(asc => ({
            id: asc.course.id,
            name: asc.course.name,
            grade: asc.course.grade,
            section: asc.course.section
          }))
        });
      }
    }

    return Array.from(subjectMap.values());
  }
}
