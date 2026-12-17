import bcrypt from 'bcryptjs';
import db from './db.js';

db.exec('DELETE FROM favorites; DELETE FROM invoices; DELETE FROM contracts; DELETE FROM requests; DELETE FROM units; DELETE FROM users;');
db.exec("DELETE FROM sqlite_sequence;");

const addUser = db.prepare('INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)');
addUser.run('Адміністратор', 'admin@sklad.ua', '+380000000000', bcrypt.hashSync('admin123', 10), 'admin');
addUser.run('Тестовий Орендар', 'user@sklad.ua', '+380111111111', bcrypt.hashSync('user123', 10), 'tenant');

const addUnit = db.prepare('INSERT INTO units (title, type, area_m2, price_month, description, status, model_key) VALUES (?, ?, ?, ?, ?, ?, ?)');

// Бокси 01-10 стоять в ряд на 3D-базі (model_key = box_01..box_10)
const busyBoxes = [1, 2, 3, 4, 6, 7, 9];
for (let i = 1; i <= 10; i++) {
  const num = String(i).padStart(2, '0');
  addUnit.run(
    'Бокс ' + num, 'box', 90, 8500,
    'Бокс 90 м², рулонні ворота 5×4.8 м, висота 6 м, світло і розетка, доступ 24/7',
    busyBoxes.includes(i) ? 'busy' : 'free',
    'box_' + num
  );
}

// Склад і офіс здаються цілком (секції і кабінети — це вже всередині)
const units = [
  ['Склад №1', 'warehouse', 970, 145000, 'Склад 44×22 м: три доки для фур, висота 9 м, секції-клітки і офіс на 2 поверхи всередині', 'free', 'warehouse'],
  ['Офіс', 'office', 640, 96000, 'Двоповерховий офіс 20×16 м: рецепція, open space на 16 місць, переговорна, лаунж, кабінет', 'free', 'office']
];
units.forEach(u => addUnit.run(...u));

console.log('Базу заповнено тестовими даними');
console.log('admin@sklad.ua / admin123');
console.log('user@sklad.ua / user123');
