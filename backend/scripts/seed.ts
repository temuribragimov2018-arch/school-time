import 'dotenv/config';
import { prisma } from '../src/utils/prisma.js';
import { hashPassword } from '../src/utils/password.js';

async function main() {
  console.log('Seeding School Time demo data...');

  let school = await prisma.school.findFirst();
  if (!school) {
    school = await prisma.school.create({
      data: { name: 'School Time Demo School', address: 'Demo City, 1' },
    });
  }

  // Subjects
  const subjectNames = ['Математика', 'Русский язык', 'История', 'Физика', 'Информатика', 'Английский язык'];
  const subjects = [];
  for (const name of subjectNames) {
    let s = await prisma.subject.findFirst({ where: { name, schoolId: school.id } });
    if (!s) {
      s = await prisma.subject.create({
        data: { name, schoolId: school.id, color: '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0') },
      });
    }
    subjects.push(s);
  }

  // Classes
  const classNames = ['8-А', '8-Б', '9-А'];
  const classes = [];
  for (const name of classNames) {
    let c = await prisma.class.findFirst({ where: { name, schoolId: school.id } });
    if (!c) {
      const code = `${name.replace(/[^A-Za-z0-9]/g, '').toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      c = await prisma.class.create({
        data: { name, classCode: code, schoolId: school.id, gradeLevel: parseInt(name) },
      });
    }
    classes.push(c);
  }

  // Teachers
  const teacherData = [
    { first: 'Алексей', last: 'Петров', middle: 'Сергеевич', login: 'teacher1' },
    { first: 'Мария', last: 'Иванова', middle: 'Петровна', login: 'teacher2' },
    { first: 'Игорь', last: 'Сидоров', middle: 'Викторович', login: 'teacher3' },
  ];
  const teachers = [];
  for (let i = 0; i < teacherData.length; i++) {
    const t = teacherData[i];
    let user = await prisma.user.findUnique({ where: { login: t.login } });
    if (!user) {
      const hash = await hashPassword('teacher123');
      user = await prisma.user.create({
        data: {
          login: t.login,
          passwordHash: hash,
          firstName: t.first,
          lastName: t.last,
          middleName: t.middle,
          role: 'teacher',
          schoolId: school.id,
          mustChangePassword: true,
          teacher: {
            create: { teacherId: `TC-2026-000${i + 1}` },
          },
        },
        include: { teacher: true },
      });
      if (user.teacher) {
        await prisma.teacherSubject.create({
          data: { teacherId: user.teacher.id, subjectId: subjects[i % subjects.length].id },
        });
      }
    }
    teachers.push(user);
  }

  // Students
  const firstNames = ['Анна', 'Борис', 'Виктория', 'Григорий', 'Дарья', 'Егор', 'Жанна', 'Илья', 'Ксения', 'Лев', 'Марина', 'Никита', 'Ольга', 'Павел', 'Регина'];
  const lastNames = ['Смирнова', 'Козлов', 'Новикова', 'Морозов', 'Волкова', 'Лебедев', 'Соколова', 'Кузнецов', 'Попова', 'Васильев', 'Петрова', 'Соловьёв', 'Орлова', 'Александров', 'Фёдорова'];
  for (let i = 0; i < 15; i++) {
    const login = `student${i + 1}`;
    let user = await prisma.user.findUnique({ where: { login } });
    if (!user) {
      const hash = await hashPassword('student123');
      const cls = classes[i % classes.length];
      user = await prisma.user.create({
        data: {
          login,
          passwordHash: hash,
          firstName: firstNames[i],
          lastName: lastNames[i],
          role: 'student',
          schoolId: school.id,
          student: {
            create: {
              studentId: `ST-2026-${String(i + 1).padStart(5, '0')}`,
              classId: cls.id,
            },
          },
        },
      });
    }
  }

  // Schedule for first class
  const times = [
    ['08:00', '08:45'],
    ['09:00', '09:45'],
    ['10:00', '10:45'],
    ['11:00', '11:45'],
    ['12:00', '12:45'],
  ];
  for (const cls of classes) {
    const existing = await prisma.scheduleSlot.count({ where: { classId: cls.id } });
    if (existing === 0) {
      for (let day = 1; day <= 5; day++) {
        for (let l = 0; l < 5; l++) {
          await prisma.scheduleSlot.create({
            data: {
              classId: cls.id,
              subjectId: subjects[l % subjects.length].id,
              dayOfWeek: day,
              startTime: times[l][0],
              endTime: times[l][1],
              room: `${100 + l}`,
            },
          });
        }
      }
    }
  }

  // Sample grades & homework
  const students = await prisma.student.findMany({ take: 10 });
  const teacher = await prisma.teacher.findFirst();
  if (teacher && students.length) {
    for (const st of students.slice(0, 5)) {
      for (const sub of subjects.slice(0, 3)) {
        await prisma.grade.create({
          data: {
            studentId: st.id,
            subjectId: sub.id,
            teacherId: teacher.id,
            value: 3 + Math.floor(Math.random() * 3),
            workType: 'homework',
          },
        });
      }
    }

    const hwCount = await prisma.homework.count();
    if (hwCount === 0) {
      await prisma.homework.create({
        data: {
          subjectId: subjects[0].id,
          classId: classes[0].id,
          teacherId: teacher.id,
          title: 'Квадратные уравнения',
          description: 'Решить задачи 1-10 из учебника',
          deadline: new Date(Date.now() + 2 * 86400000),
        },
      });
      await prisma.homework.create({
        data: {
          subjectId: subjects[1].id,
          classId: classes[0].id,
          teacherId: teacher.id,
          title: 'Сочинение',
          description: 'Написать эссе на 200 слов',
          deadline: new Date(Date.now() + 5 * 86400000),
        },
      });
    }
  }

  // Academic year
  const ay = await prisma.academicYear.findFirst({ where: { schoolId: school.id } });
  if (!ay) {
    await prisma.academicYear.create({
      data: {
        name: '2026–2027',
        schoolId: school.id,
        startDate: new Date('2026-09-01'),
        endDate: new Date('2027-05-31'),
        isCurrent: true,
      },
    });
  }

  console.log('Seed completed successfully!');
  console.log('Demo logins:');
  console.log('  admin / Admin123!');
  console.log('  director / Director123!');
  console.log('  teacher1 / teacher123');
  console.log('  student1 / student123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
