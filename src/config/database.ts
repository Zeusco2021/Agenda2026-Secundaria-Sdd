import { DataSource } from 'typeorm';
import { Teacher } from '../models/Teacher';
import { Parent } from '../models/Parent';
import { Student } from '../models/Student';
import { Course } from '../models/Course';
import { Subject } from '../models/Subject';
import { StudentParent } from '../models/StudentParent';
import { SubjectCourse } from '../models/SubjectCourse';
import { Notification } from '../models/Notification';
import { ReadConfirmation } from '../models/ReadConfirmation';
import { SchoolDay } from '../models/SchoolDay';
import { SchoolDayEvent } from '../models/SchoolDayEvent';
import * as dotenv from 'dotenv';

dotenv.config();

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_DATABASE || 'agenda_escolar',
  synchronize: process.env.NODE_ENV === 'development',
  logging: process.env.NODE_ENV === 'development',
  entities: [
    Teacher,
    Parent,
    Student,
    Course,
    Subject,
    StudentParent,
    SubjectCourse,
    Notification,
    ReadConfirmation,
    SchoolDay,
    SchoolDayEvent
  ],
  migrations: ['src/migrations/**/*.ts'],
  subscribers: []
});
