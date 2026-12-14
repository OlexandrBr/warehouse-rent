import bcrypt from 'bcryptjs';
import db from './db.js';

db.exec('DELETE FROM invoices; DELETE FROM contracts; DELETE FROM requests; DELETE FROM units; DELETE FROM users;');
db.exec("DELETE FROM sqlite_sequence;");

const addUser = db.prepare('INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)');
addUser.run('Адміністратор', 'admin@sklad.ua', '+380000000000', bcrypt.hashSync('admin123', 10), 'admin');
addUser.run('Тестовий Орендар', 'user@sklad.ua', '+380111111111', bcrypt.hashSync('user123', 10), 'tenant');

const addUnit = db.prepare('INSERT INTO units (title, type, area_m2, price_month, description, status) VALUES (?, ?, ?, ?, ?, ?)');
const units = [
  ['Бокс А-1', 'box', 4, 900, 'Невеликий бокс для речей, доступ 24/7', 'free'],
  ['Бокс А-2', 'box', 8, 1500, 'Бокс для меблів і техніки', 'free'],
  ['Бокс Б-5', 'box', 12, 2100, 'Великий бокс з широкими дверима', 'busy'],
  ['Склад №1', 'warehouse', 120, 18000, 'Склад з рампою для вантажівок', 'free'],
  ['Склад №2', 'warehouse', 300, 40000, 'Опалюваний склад, висота стелі 6 м', 'free'],
  ['Склад №3', 'warehouse', 80, 12500, 'Склад біля в\'їзду, є охорона', 'busy'],
  ['Офіс 101', 'office', 20, 6000, 'Офіс на першому поверсі поруч зі складами', 'free'],
  ['Офіс 205', 'office', 35, 9500, 'Світлий офіс з вікнами на дві сторони', 'free']
];
units.forEach(u => addUnit.run(...u));

console.log('Базу заповнено тестовими даними');
console.log('admin@sklad.ua / admin123');
console.log('user@sklad.ua / user123');
