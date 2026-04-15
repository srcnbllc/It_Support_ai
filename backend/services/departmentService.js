/**
 * Department Service
 * Manages department definitions, permissions, and department-aware routing
 */

const fs = require('fs');
const path = require('path');

const departmentsFile = path.join(__dirname, '../../knowledge/departments.json');

const DEFAULT_DEPARTMENTS = [
  {
    id: 'BT',
    name: 'Bilgi İşlem (BT)',
    description: 'Teknoloji altyapısı ve yazılım sistemleri',
    topics: ['network', 'hardware', 'software', 'vpn', 'server'],
    head: 'BT Direktörü',
    extension: '1234',
    email: 'bt@bogaziciyonetim.com'
  },
  {
    id: 'IK',
    name: 'İnsan Kaynakları',
    description: 'Personel işlemleri ve insan kaynakları yönetimi',
    topics: ['hr', 'leave', 'payroll', 'recruitment'],
    head: 'İK Direktörü',
    extension: '1100',
    email: 'ik@bogaziciyonetim.com'
  },
  {
    id: 'Muhasebe',
    name: 'Muhasebe & Finans',
    description: 'Mali işlemler ve finansal raporlama',
    topics: ['finance', 'billing', 'accounting'],
    head: 'Mali İşler Direktörü',
    extension: '1200',
    email: 'muhasebe@bogaziciyonetim.com'
  },
  {
    id: 'Saha Operasyon',
    name: 'Saha Operasyonları',
    description: 'Tesis bakım ve saha ekipleri',
    topics: ['facility', 'maintenance', 'field'],
    head: 'Operasyon Müdürü',
    extension: '1300',
    email: 'operasyon@bogaziciyonetim.com'
  },
  {
    id: 'Yönetim',
    name: 'Üst Yönetim',
    description: 'Genel müdürlük ve yönetim kurulu',
    topics: ['all'],
    head: 'Genel Müdür',
    extension: '1000',
    email: 'yonetim@bogaziciyonetim.com'
  },
  {
    id: 'Genel',
    name: 'Genel / Bilinmiyor',
    description: 'Departmanı belirlenemeyen kullanıcılar',
    topics: ['general'],
    head: null,
    extension: '1234',
    email: 'bt@bogaziciyonetim.com'
  }
];

let departmentsCache = null;

function ensureDepartmentsFile() {
  if (!fs.existsSync(departmentsFile)) {
    fs.writeFileSync(departmentsFile, JSON.stringify(DEFAULT_DEPARTMENTS, null, 2));
  }
}

function getDepartments() {
  if (departmentsCache) return departmentsCache;
  try {
    ensureDepartmentsFile();
    departmentsCache = JSON.parse(fs.readFileSync(departmentsFile, 'utf8'));
    return departmentsCache;
  } catch (e) {
    return DEFAULT_DEPARTMENTS;
  }
}

function getDepartmentById(id) {
  const depts = getDepartments();
  return depts.find(d => d.id === id || d.name === id) || null;
}

function addDepartment(dept) {
  const depts = getDepartments();
  const exists = depts.findIndex(d => d.id === dept.id);
  if (exists >= 0) {
    depts[exists] = { ...depts[exists], ...dept };
  } else {
    depts.push(dept);
  }
  fs.writeFileSync(departmentsFile, JSON.stringify(depts, null, 2));
  departmentsCache = depts;
  return depts;
}

function deleteDepartment(id) {
  let depts = getDepartments();
  depts = depts.filter(d => d.id !== id);
  fs.writeFileSync(departmentsFile, JSON.stringify(depts, null, 2));
  departmentsCache = depts;
  return depts;
}

module.exports = { getDepartments, getDepartmentById, addDepartment, deleteDepartment };
