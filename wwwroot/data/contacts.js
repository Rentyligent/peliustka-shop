// Публічні контакти магазину. Телефон у форматі +380XXXXXXXXX, назви профілів без @.
const contacts = {
  phone: '',
  instagram: '',
  tiktok: ''
};

function addContact(label,url) {
  const link = document.createElement('a');
  link.textContent = label;
  link.href = url;
  link.rel = 'noopener noreferrer';
  $('#shopLinks').append(link);
  $('#contactTitle').textContent = $('#contactsLink').textContent = 'Контакти';
}
if (/^\+380\d{9}$/.test(contacts.phone)) addContact(contacts.phone, 'tel:' + contacts.phone);
if (/^[\w.]+$/.test(contacts.instagram)) addContact('Instagram','https://www.instagram.com/' + contacts.instagram + '/');
if (/^[\w.]+$/.test(contacts.tiktok)) addContact('TikTok','https://www.tiktok.com/@' + contacts.tiktok);
