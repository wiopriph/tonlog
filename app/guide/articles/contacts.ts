import type { GuideArticle } from '../types'
import { links, list, note, text } from '../types'

export const contacts: GuideArticle = {
  slug: 'contacts',
  group: 'clients',
  icon: 'i-lucide-contact',
  appLink: '/app/contacts',
  en: {
    title: 'Contacts',
    summary: 'Everyone the company settles with: clients, shops, workshops and owners of hired machines. One list, one card for each.',
    sections: [
      {
        heading: 'One card for everything',
        blocks: [
          text('A contact has no role to choose. The same company can be your client in one order and your supplier in a purchase, and both are seen in one card.'),
          text('The list has two quick filters: "Clients" for contacts with orders and "We buy from" for contacts with purchases.'),
        ],
      },
      {
        heading: 'Add a contact',
        blocks: [
          list([
            'Open "More", then "Contacts", and add a contact: the name, and if you like the contact person, the phone and notes.',
            'Or type a new name right in the form of an order, an expense or a payment. The contact is created at once.',
          ]),
        ],
      },
      {
        heading: 'What the card shows',
        blocks: [
          list([
            '"Owes us": charged to this client minus received from them.',
            '"We owe": bought from this contact minus paid to them.',
            'The "Received" and "Paid" buttons add a payment with this contact already chosen.',
            'The orders, the charges, the purchases and the payments of the contact.',
          ]),
          note('The two debts are shown separately and are never set off against each other. If you agree a set-off, record it as two payments.'),
          links(['debts']),
        ],
      },
      {
        heading: 'Old debts',
        blocks: [
          text('If a contact already owed you, or you owed them, on the day you started keeping the books in Tonlog, tap "Edit" in the card and enter the amount under "Old debts at the start of tracking". A negative number is an advance.'),
        ],
      },
      {
        heading: 'A contact you no longer work with',
        blocks: [
          text('Tap "Edit" in the card and then "Archive". An archived contact is not offered in new entries, and its history stays.'),
        ],
      },
    ],
  },
  th: {
    title: 'ผู้ติดต่อ',
    summary: 'ทุกคนที่บริษัทมีการรับจ่ายเงินด้วย: ลูกค้า ร้านค้า อู่ซ่อม และเจ้าของเครื่องจักรที่เช่ามา รายชื่อเดียว คนละหนึ่งหน้า',
    sections: [
      {
        heading: 'หน้าเดียวสำหรับทุกอย่าง',
        blocks: [
          text('ผู้ติดต่อไม่ต้องเลือกบทบาท บริษัทเดียวกันเป็นลูกค้าของคุณในออเดอร์หนึ่งและเป็นผู้ขายในการซื้ออีกครั้งได้ และเห็นทั้งสองอย่างในหน้าเดียว'),
          text('รายชื่อมีตัวกรองด่วนสองตัว: "ลูกค้า" สำหรับผู้ติดต่อที่มีออเดอร์ และ "ที่เราซื้อของ" สำหรับผู้ติดต่อที่เราซื้อของด้วย'),
        ],
      },
      {
        heading: 'เพิ่มผู้ติดต่อ',
        blocks: [
          list([
            'เปิด "เพิ่มเติม" แล้วเปิด "ผู้ติดต่อ" และเพิ่มผู้ติดต่อ: ชื่อ และถ้าต้องการก็ใส่ชื่อผู้ประสานงาน เบอร์โทร และหมายเหตุ',
            'หรือพิมพ์ชื่อใหม่ในฟอร์มของออเดอร์ ค่าใช้จ่าย หรือรายการเงินได้เลย ผู้ติดต่อจะถูกสร้างทันที',
          ]),
        ],
      },
      {
        heading: 'หน้าของผู้ติดต่อแสดงอะไร',
        blocks: [
          list([
            '"เขาค้างเรา": ยอดที่เรียกเก็บจากลูกค้ารายนี้ ลบด้วยยอดที่รับมาแล้ว',
            '"เราค้างเขา": ยอดที่ซื้อจากผู้ติดต่อรายนี้ ลบด้วยยอดที่จ่ายไปแล้ว',
            'ปุ่ม "รับเงิน" และ "จ่ายเงิน" เพิ่มรายการเงินโดยเลือกผู้ติดต่อนี้ไว้แล้ว',
            'ออเดอร์ รายการเรียกเก็บ การซื้อ และรายการเงินของผู้ติดต่อ',
          ]),
          note('ยอดค้างสองฝั่งแสดงแยกกันและไม่หักลบกันเอง ถ้าตกลงหักลบกัน ให้บันทึกเป็นรายการเงินสองรายการ'),
          links(['debts']),
        ],
      },
      {
        heading: 'ยอดค้างเก่า',
        blocks: [
          text('ถ้าผู้ติดต่อค้างคุณอยู่แล้ว หรือคุณค้างเขาอยู่แล้ว ในวันที่เริ่มบันทึกบัญชีใน Tonlog ให้แตะ "แก้ไข" ในหน้าของผู้ติดต่อ แล้วใส่ยอดใต้หัวข้อยอดค้างเก่า ณ วันเริ่มบันทึกบัญชี ตัวเลขติดลบคือเงินล่วงหน้า'),
        ],
      },
      {
        heading: 'ผู้ติดต่อที่ไม่ได้ทำงานด้วยแล้ว',
        blocks: [
          text('แตะ "แก้ไข" ในหน้าของผู้ติดต่อ แล้วแตะ "เก็บถาวร" ผู้ติดต่อที่เก็บถาวรแล้วจะไม่แสดงให้เลือกในรายการใหม่ และประวัติยังอยู่'),
        ],
      },
    ],
  },
  ru: {
    title: 'Контакты',
    summary: 'Все, с кем компания рассчитывается: клиенты, магазины, мастерские и владельцы арендованной техники. Один список, по одной карточке на каждого.',
    sections: [
      {
        heading: 'Одна карточка на все',
        blocks: [
          text('У контакта не нужно выбирать роль. Одна и та же компания может быть вашим клиентом в заказе и поставщиком в покупке, и то и другое видно в одной карточке.'),
          text('В списке есть два быстрых фильтра: "Клиенты" для контактов с заказами и "У кого покупаем" для контактов с покупками.'),
        ],
      },
      {
        heading: 'Добавить контакт',
        blocks: [
          list([
            'Откройте "Еще", потом "Контакты", и добавьте контакт: название и, если хотите, контактное лицо, телефон и заметки.',
            'Или введите новое название прямо в форме заказа, расхода или платежа. Контакт создается сразу.',
          ]),
        ],
      },
      {
        heading: 'Что показывает карточка',
        blocks: [
          list([
            '"Должен нам": начислено этому клиенту минус получено от него.',
            '"Мы должны": куплено у этого контакта минус оплачено ему.',
            'Кнопки "Получено" и "Выплачено" добавляют платеж с уже выбранным контактом.',
            'Заказы, начисления, покупки и платежи контакта.',
          ]),
          note('Два долга показаны отдельно и никогда не зачитываются друг против друга. Если вы договорились о взаимозачете, запишите его двумя платежами.'),
          links(['debts']),
        ],
      },
      {
        heading: 'Старые долги',
        blocks: [
          text('Если контакт уже был должен вам или вы ему в день, когда вы начали вести учет в Tonlog, нажмите "Изменить" в карточке и внесите сумму в блоке "Старые долги на начало учета". Отрицательное число - это аванс.'),
        ],
      },
      {
        heading: 'Контакт, с которым больше не работаете',
        blocks: [
          text('Нажмите "Изменить" в карточке, затем "В архив". Контакт в архиве не предлагается в новых записях, а его история остается.'),
        ],
      },
    ],
  },
}
