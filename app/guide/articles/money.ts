import type { GuideArticle } from '../types'
import { example, links, list, note, steps, text } from '../types'

export const money: GuideArticle = {
  slug: 'money',
  group: 'money',
  icon: 'i-lucide-wallet',
  appLink: '/app/money',
  en: {
    title: 'Money',
    summary: 'The real movements of money: what the company received and what it paid.',
    sections: [
      {
        heading: 'Add a payment',
        blocks: [
          steps([
            'Open "Money" and add a payment.',
            'Choose "Received" or "Paid", enter the amount and the date the money moved.',
            'Choose from whom or to whom: a contact or an employee. Their debt is shown under the name.',
            'If you like, name the order the client paid for, or the purchase you paid. Without them the payment still reduces the debt.',
            'The transfer number has its own field, "Transfer no.".',
          ]),
        ],
      },
      {
        heading: 'Payments Tonlog makes itself',
        blocks: [
          text('An expense saved with "Paid at once" already contains its payment. Such a payment is changed in the expense, not in "Money".'),
          links(['expenses']),
        ],
      },
      {
        heading: 'Company money today',
        blocks: [
          text('The money of the company is one number: cash and bank accounts together. Tonlog takes the amount you entered for the morning of the start date, adds everything received and subtracts everything paid since then.'),
          example([
            'Money on the morning of the start date: 50,000.',
            'Received since then: 30,000. Paid since then: 22,000.',
            'Company money today: 58,000.',
          ]),
          note('Until the start date and the opening amount are entered in "Settings", the screen shows "Not set" and only the movement of money.'),
        ],
      },
      {
        heading: 'The screen of a period',
        blocks: [
          list([
            'Four numbers for the week or the month: at the start, received, paid and the change. Below them is the list of payments.',
            'Filters: "To clarify", received or paid, and contact.',
            'A payment marked "To clarify" is saved but not counted in the money and the debts.',
            'The "Debts" button opens the list of who owes whom.',
          ]),
          links(['debts']),
        ],
      },
    ],
  },
  th: {
    title: 'เงิน',
    summary: 'การเคลื่อนไหวของเงินจริง: บริษัทรับเงินอะไรและจ่ายเงินอะไร',
    sections: [
      {
        heading: 'เพิ่มรายการเงิน',
        blocks: [
          steps([
            'เปิด "เงิน" แล้วเพิ่มรายการ',
            'เลือก "รับเงิน" หรือ "จ่ายเงิน" แล้วใส่ยอดเงินและวันที่เงินเคลื่อนไหว',
            'เลือกว่ารับจากใครหรือจ่ายให้ใคร: ผู้ติดต่อหรือพนักงาน ยอดค้างจะแสดงอยู่ใต้ชื่อ',
            'ถ้าต้องการ ระบุออเดอร์ที่ลูกค้าจ่าย หรือการซื้อที่คุณจ่าย ถ้าไม่ระบุ รายการเงินก็ยังลดยอดค้างอยู่ดี',
            'เลขที่โอนเงินมีช่องของตัวเอง คือ "เลขที่โอน"',
          ]),
        ],
      },
      {
        heading: 'รายการเงินที่ Tonlog สร้างให้เอง',
        blocks: [
          text('ค่าใช้จ่ายที่บันทึกแบบ "จ่ายแล้วทันที" มีรายการจ่ายเงินอยู่ในตัวแล้ว รายการแบบนี้ให้แก้ที่ค่าใช้จ่าย ไม่ใช่ที่ "เงิน"'),
          links(['expenses']),
        ],
      },
      {
        heading: 'เงินของบริษัทวันนี้',
        blocks: [
          text('เงินของบริษัทคือตัวเลขเดียว: เงินสดและบัญชีธนาคารรวมกัน Tonlog เอายอดที่คุณใส่ไว้สำหรับเช้าวันเริ่มต้น บวกทุกอย่างที่รับมา และลบทุกอย่างที่จ่ายไปตั้งแต่วันนั้น'),
          example([
            'เงินในเช้าวันเริ่มต้น: 50,000',
            'รับมาตั้งแต่วันนั้น: 30,000 จ่ายไปตั้งแต่วันนั้น: 22,000',
            'เงินของบริษัทวันนี้: 58,000',
          ]),
          note('ถ้ายังไม่ใส่วันเริ่มต้นและยอดตั้งต้นใน "การตั้งค่า" หน้าจอจะแสดงว่ายังไม่ได้ตั้งค่า และแสดงเฉพาะการเคลื่อนไหวของเงิน'),
        ],
      },
      {
        heading: 'หน้าจอของช่วงเวลา',
        blocks: [
          list([
            'ตัวเลขสี่ตัวของสัปดาห์หรือเดือน: ต้นช่วง รับเงิน จ่ายเงิน และการเปลี่ยนแปลง ด้านล่างคือรายการเงิน',
            'ตัวกรอง: "ต้องตรวจสอบ" รับเงินหรือจ่ายเงิน และผู้ติดต่อ',
            'รายการเงินที่มีเครื่องหมาย "ต้องตรวจสอบ" ถูกบันทึกไว้ แต่ไม่นับในเงินและยอดค้าง',
            'ปุ่ม "ยอดค้าง" เปิดรายการว่าใครค้างใคร',
          ]),
          links(['debts']),
        ],
      },
    ],
  },
  ru: {
    title: 'Деньги',
    summary: 'Настоящие движения денег: что компания получила и что заплатила.',
    sections: [
      {
        heading: 'Добавить платеж',
        blocks: [
          steps([
            'Откройте "Деньги" и добавьте платеж.',
            'Выберите "Получено" или "Выплачено", введите сумму и дату движения денег.',
            'Выберите, от кого или кому: контакт или сотрудник. Под именем показан его долг.',
            'Если хотите, укажите заказ, за который заплатил клиент, или покупку, которую оплатили вы. Без них платеж все равно уменьшит долг.',
            'Для номера перевода есть свое поле "Перевод №".',
          ]),
        ],
      },
      {
        heading: 'Платежи, которые Tonlog создает сам',
        blocks: [
          text('Расход, сохраненный с отметкой "Оплачено сразу", уже содержит свой платеж. Такой платеж меняется в расходе, а не в "Деньги".'),
          links(['expenses']),
        ],
      },
      {
        heading: 'Деньги компании сегодня',
        blocks: [
          text('Деньги компании - это одно число: наличные и счета в банке вместе. Tonlog берет сумму, которую вы указали на утро даты начала, прибавляет все полученное и вычитает все выплаченное с тех пор.'),
          example([
            'Деньги на утро даты начала: 50 000.',
            'Получено с тех пор: 30 000. Выплачено с тех пор: 22 000.',
            'Деньги компании сегодня: 58 000.',
          ]),
          note('Пока дата начала и сумма на начало не указаны в "Настройки", экран показывает "Не указано" и только движение денег.'),
        ],
      },
      {
        heading: 'Экран периода',
        blocks: [
          list([
            'Четыре числа за неделю или месяц: на начало, получено, выплачено и изменение. Ниже список платежей.',
            'Фильтры: "Уточнить", получено или выплачено, контакт.',
            'Платеж с отметкой "Уточнить" сохраняется, но не считается в деньгах и долгах.',
            'Кнопка "Долги" открывает список, кто кому должен.',
          ]),
          links(['debts']),
        ],
      },
    ],
  },
}
