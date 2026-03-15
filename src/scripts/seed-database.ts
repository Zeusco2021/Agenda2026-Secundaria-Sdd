import 'reflect-metadata';
import { AppDataSource } from '../config/database';
import { Teacher } from '../models/Teacher';
import { Parent } from '../models/Parent';
import { Student } from '../models/Student';
import { Course } from '../models/Course';
import { Subject } from '../models/Subject';
import { StudentParent } from '../models/StudentParent';
import { SubjectCourse } from '../models/SubjectCourse';
import { SchoolDay } from '../models/SchoolDay';
import { SchoolDayEvent } from '../models/SchoolDayEvent';
import { RelationshipType } from '../models/StudentParent';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';

/**
 * Seed script to populate the database with initial test data
 * 
 * Creates:
 * - 3 teachers (Math, Science, History)
 * - 3 courses (7th Grade A, 7th Grade B, 8th Grade A)
 * - 6 students (2 per course)
 * - 9 parents (some students have 2 parents)
 * - 3 subjects with course associations
 * - School days for the current month
 */

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...\n');

    // Connect to database
    console.log('🔌 Connecting to database...');
    await AppDataSource.initialize();
    console.log('✓ Connected\n');

    // Hash password for all users (same password for testing)
    const hashedPassword = await bcrypt.hash('password123', 10);

    // ========== CREATE COURSES ==========
    console.log('📚 Creating courses...');
    const courseRepo = AppDataSource.getRepository(Course);
    
    const course7A = courseRepo.create({
      id: uuidv4(),
      name: '7th Grade Section A',
      grade: '7',
      section: 'A'
    });

    const course7B = courseRepo.create({
      id: uuidv4(),
      name: '7th Grade Section B',
      grade: '7',
      section: 'B'
    });

    const course8A = courseRepo.create({
      id: uuidv4(),
      name: '8th Grade Section A',
      grade: '8',
      section: 'A'
    });

    await courseRepo.save([course7A, course7B, course8A]);
    console.log(`✓ Created 3 courses\n`);

    // ========== CREATE TEACHERS ==========
    console.log('👨‍🏫 Creating teachers...');
    const teacherRepo = AppDataSource.getRepository(Teacher);
    
    const teacherMath = teacherRepo.create({
      id: uuidv4(),
      fullName: 'Prof. María González',
      email: 'maria.gonzalez@school.edu',
      username: 'mgonzalez',
      passwordHash: hashedPassword
    });

    const teacherScience = teacherRepo.create({
      id: uuidv4(),
      fullName: 'Prof. Carlos Ramírez',
      email: 'carlos.ramirez@school.edu',
      username: 'cramirez',
      passwordHash: hashedPassword
    });

    const teacherHistory = teacherRepo.create({
      id: uuidv4(),
      fullName: 'Prof. Ana Martínez',
      email: 'ana.martinez@school.edu',
      username: 'amartinez',
      passwordHash: hashedPassword
    });

    await teacherRepo.save([teacherMath, teacherScience, teacherHistory]);
    console.log(`✓ Created 3 teachers\n`);

    // ========== CREATE SUBJECTS ==========
    console.log('📖 Creating subjects...');
    const subjectRepo = AppDataSource.getRepository(Subject);
    
    const subjectMath = subjectRepo.create({
      id: uuidv4(),
      name: 'Matemáticas',
      teacher: teacherMath
    });

    const subjectScience = subjectRepo.create({
      id: uuidv4(),
      name: 'Ciencias Naturales',
      teacher: teacherScience
    });

    const subjectHistory = subjectRepo.create({
      id: uuidv4(),
      name: 'Historia',
      teacher: teacherHistory
    });

    await subjectRepo.save([subjectMath, subjectScience, subjectHistory]);
    console.log(`✓ Created 3 subjects\n`);

    // ========== ASSOCIATE SUBJECTS WITH COURSES ==========
    console.log('🔗 Associating subjects with courses...');
    const subjectCourseRepo = AppDataSource.getRepository(SubjectCourse);
    
    // Math taught in all courses
    await subjectCourseRepo.save([
      { subjectId: subjectMath.id, courseId: course7A.id },
      { subjectId: subjectMath.id, courseId: course7B.id },
      { subjectId: subjectMath.id, courseId: course8A.id }
    ]);

    // Science taught in all courses
    await subjectCourseRepo.save([
      { subjectId: subjectScience.id, courseId: course7A.id },
      { subjectId: subjectScience.id, courseId: course7B.id },
      { subjectId: subjectScience.id, courseId: course8A.id }
    ]);

    // History taught in all courses
    await subjectCourseRepo.save([
      { subjectId: subjectHistory.id, courseId: course7A.id },
      { subjectId: subjectHistory.id, courseId: course7B.id },
      { subjectId: subjectHistory.id, courseId: course8A.id }
    ]);

    console.log(`✓ Associated subjects with courses\n`);

    // ========== CREATE PARENTS ==========
    console.log('👪 Creating parents...');
    const parentRepo = AppDataSource.getRepository(Parent);
    
    const parents = [
      { fullName: 'Juan Pérez', email: 'juan.perez@email.com', username: 'jperez', phone: '555-0101' },
      { fullName: 'Laura Pérez', email: 'laura.perez@email.com', username: 'lperez', phone: '555-0102' },
      { fullName: 'Roberto García', email: 'roberto.garcia@email.com', username: 'rgarcia', phone: '555-0103' },
      { fullName: 'Carmen López', email: 'carmen.lopez@email.com', username: 'clopez', phone: '555-0104' },
      { fullName: 'Miguel Torres', email: 'miguel.torres@email.com', username: 'mtorres', phone: '555-0105' },
      { fullName: 'Sofia Torres', email: 'sofia.torres@email.com', username: 'storres', phone: '555-0106' },
      { fullName: 'Diego Fernández', email: 'diego.fernandez@email.com', username: 'dfernandez', phone: '555-0107' },
      { fullName: 'Elena Ruiz', email: 'elena.ruiz@email.com', username: 'eruiz', phone: '555-0108' },
      { fullName: 'Patricia Morales', email: 'patricia.morales@email.com', username: 'pmorales', phone: '555-0109' }
    ];

    const createdParents = await Promise.all(
      parents.map(p => parentRepo.save(parentRepo.create({
        id: uuidv4(),
        ...p,
        passwordHash: hashedPassword
      })))
    );

    console.log(`✓ Created ${createdParents.length} parents\n`);

    // ========== CREATE STUDENTS ==========
    console.log('👨‍🎓 Creating students...');
    const studentRepo = AppDataSource.getRepository(Student);
    
    const student1 = studentRepo.create({
      id: uuidv4(),
      fullName: 'Pedro Pérez García',
      course: course7A
    });

    const student2 = studentRepo.create({
      id: uuidv4(),
      fullName: 'Ana López Martínez',
      course: course7A
    });

    const student3 = studentRepo.create({
      id: uuidv4(),
      fullName: 'Luis Torres Sánchez',
      course: course7B
    });

    const student4 = studentRepo.create({
      id: uuidv4(),
      fullName: 'María Fernández Ruiz',
      course: course7B
    });

    const student5 = studentRepo.create({
      id: uuidv4(),
      fullName: 'Carlos Morales Díaz',
      course: course8A
    });

    const student6 = studentRepo.create({
      id: uuidv4(),
      fullName: 'Isabel García López',
      course: course8A
    });

    await studentRepo.save([student1, student2, student3, student4, student5, student6]);
    console.log(`✓ Created 6 students\n`);

    // ========== ASSOCIATE STUDENTS WITH PARENTS ==========
    console.log('🔗 Associating students with parents...');
    const studentParentRepo = AppDataSource.getRepository(StudentParent);
    
    // Student 1 has 2 parents (father and mother)
    await studentParentRepo.save([
      { studentId: student1.id, parentId: createdParents[0].id, relationshipType: RelationshipType.FATHER },
      { studentId: student1.id, parentId: createdParents[1].id, relationshipType: RelationshipType.MOTHER }
    ]);

    // Student 2 has 1 parent (mother)
    await studentParentRepo.save([
      { studentId: student2.id, parentId: createdParents[2].id, relationshipType: RelationshipType.MOTHER }
    ]);

    // Student 3 has 2 parents (father and mother)
    await studentParentRepo.save([
      { studentId: student3.id, parentId: createdParents[3].id, relationshipType: RelationshipType.FATHER },
      { studentId: student3.id, parentId: createdParents[4].id, relationshipType: RelationshipType.MOTHER }
    ]);

    // Student 4 has 2 parents (father and mother)
    await studentParentRepo.save([
      { studentId: student4.id, parentId: createdParents[5].id, relationshipType: RelationshipType.FATHER },
      { studentId: student4.id, parentId: createdParents[6].id, relationshipType: RelationshipType.MOTHER }
    ]);

    // Student 5 has 1 parent (mother)
    await studentParentRepo.save([
      { studentId: student5.id, parentId: createdParents[7].id, relationshipType: RelationshipType.MOTHER }
    ]);

    // Student 6 has 1 parent (legal guardian)
    await studentParentRepo.save([
      { studentId: student6.id, parentId: createdParents[8].id, relationshipType: RelationshipType.LEGAL_GUARDIAN }
    ]);

    console.log(`✓ Associated students with parents\n`);

    // ========== CREATE SCHOOL DAYS ==========
    console.log('📅 Creating school days for current month...');
    const schoolDayRepo = AppDataSource.getRepository(SchoolDay);
    const schoolDayEventRepo = AppDataSource.getRepository(SchoolDayEvent);
    
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    
    // Create school days (Monday to Friday) for the current month
    const schoolDays: SchoolDay[] = [];
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dayOfWeek = date.getDay();
      
      // Skip weekends (0 = Sunday, 6 = Saturday)
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        const schoolDay = schoolDayRepo.create({
          id: uuidv4(),
          date: date
        });
        schoolDays.push(schoolDay);
      }
    }

    await schoolDayRepo.save(schoolDays);
    console.log(`✓ Created ${schoolDays.length} school days\n`);

    // Add some events to specific school days
    if (schoolDays.length > 0) {
      console.log('🎉 Creating school events...');
      
      // Add event to first school day
      await schoolDayEventRepo.save(schoolDayEventRepo.create({
        id: uuidv4(),
        schoolDay: schoolDays[0],
        title: 'Inicio de Mes',
        description: 'Bienvenida al nuevo mes escolar'
      }));

      // Add event to middle school day if exists
      if (schoolDays.length > 10) {
        await schoolDayEventRepo.save(schoolDayEventRepo.create({
          id: uuidv4(),
          schoolDay: schoolDays[10],
          title: 'Reunión de Padres',
          description: 'Reunión general de padres de familia'
        }));
      }

      // Add event to last school day
      await schoolDayEventRepo.save(schoolDayEventRepo.create({
        id: uuidv4(),
        schoolDay: schoolDays[schoolDays.length - 1],
        title: 'Fin de Mes',
        description: 'Cierre de actividades del mes'
      }));

      console.log(`✓ Created 3 school events\n`);
    }

    // ========== SUMMARY ==========
    console.log('✅ Database seeding completed successfully!\n');
    console.log('📊 Summary:');
    console.log(`   - Teachers: 3`);
    console.log(`   - Parents: ${createdParents.length}`);
    console.log(`   - Students: 6`);
    console.log(`   - Courses: 3`);
    console.log(`   - Subjects: 3`);
    console.log(`   - School Days: ${schoolDays.length}`);
    console.log(`   - School Events: 3\n`);
    
    console.log('🔑 Test Credentials (all users):');
    console.log(`   Username: [see above] | Password: password123\n`);
    
    console.log('👨‍🏫 Teachers:');
    console.log(`   - mgonzalez (María González - Matemáticas)`);
    console.log(`   - cramirez (Carlos Ramírez - Ciencias Naturales)`);
    console.log(`   - amartinez (Ana Martínez - Historia)\n`);
    
    console.log('👪 Parents:');
    createdParents.forEach(p => console.log(`   - ${p.username} (${p.fullName})`));

    await AppDataSource.destroy();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
    process.exit(1);
  }
}

seedDatabase();
