import type { GuideArticle } from '../types'
import { example, links, list, note, text } from '../types'

export const debts: GuideArticle = {
  slug: 'debts',
  group: 'money',
  icon: 'i-lucide-scale',
  appLink: '/app/debts',
  en: {
    title: 'Debts',
    summary: 'Who owes whom today: clients, shops and employees, each in its own list.',
    sections: [
      {
        heading: 'Three lists',
        blocks: [
          list([
            '"They owe us": for each client, what was charged minus what was received.',
            '"We owe": for each shop or workshop, what was bought minus what was paid.',
            '"We owe employees": for each worker, the confirmed days of the timesheet and the bonuses minus what was paid.',
          ]),
          text('A debt is always counted the same way: what was bought, charged or earned minus what was paid. The old debts entered at the start of tracking are added to it.'),
        ],
      },
      {
        heading: 'Advances',
        blocks: [
          text('When a client paid more than was charged, the difference is an advance. It is shown as a separate line and does not reduce the debts of other clients. The same goes for your advance to a shop and for an advance to an employee.'),
          example([
            'The client paid 10,000 before the work started.',
            'At the end of the week 7,000 is charged.',
            'The advance left: 3,000.',
          ]),
          note('The lists are never set off against each other. A client who also sells you fuel is in both lists with both amounts.'),
        ],
      },
      {
        heading: 'How a debt is closed',
        blocks: [
          list([
            'A client paid: in the card of the order tap "Received", or add a payment in "Money".',
            'You paid a shop: open the unpaid expense and tap "Pay".',
            'You paid a worker: in "Timesheet and salary" tap "Pay" next to the name.',
          ]),
          links(['money', 'payroll']),
        ],
      },
      {
        heading: 'Debts on a past day',
        blocks: [
          text('On "Home" choose a past week or month and tap the debts. The list opens as it stood at the end of that period. "Show today" returns to the current debts.'),
          links(['home']),
        ],
      },
    ],
  },
  th: {
    title: 'ยอดค้าง',
    summary: 'วันนี้ใครค้างใคร: ลูกค้า ร้านค้า และพนักงาน แยกเป็นรายการของตัวเอง',
    sections: [
      {
        heading: 'สามรายการ',
        blocks: [
          list([
            '"เขาค้างเรา": ของลูกค้าแต่ละราย ยอดที่เรียกเก็บลบด้วยยอดที่รับมาแล้ว',
            '"เราค้างเขา": ของร้านค้าหรืออู่ซ่อมแต่ละแห่ง ยอดที่ซื้อลบด้วยยอดที่จ่ายไปแล้ว',
            '"เราค้างพนักงาน": ของพนักงานแต่ละคน วันที่ยืนยันแล้วในตารางลงเวลาและโบนัส ลบด้วยยอดที่จ่ายไปแล้ว',
          ]),
          text('ยอดค้างคำนวณแบบเดียวกันเสมอ: ยอดที่ซื้อ เรียกเก็บ หรือทำงานได้ ลบด้วยยอดที่จ่ายแล้ว ยอดค้างเก่าที่ใส่ไว้ตอนเริ่มบันทึกบัญชีจะถูกบวกเข้าไปด้วย'),
        ],
      },
      {
        heading: 'เงินล่วงหน้า',
        blocks: [
          text('เมื่อลูกค้าจ่ายมากกว่ายอดที่เรียกเก็บ ส่วนต่างคือเงินล่วงหน้า แสดงเป็นบรรทัดแยกและไม่ไปลดยอดค้างของลูกค้ารายอื่น เงินที่คุณจ่ายล่วงหน้าให้ร้านค้าและเงินเบิกล่วงหน้าของพนักงานก็เหมือนกัน'),
          example([
            'ลูกค้าจ่าย 10,000 ก่อนเริ่มงาน',
            'สิ้นสัปดาห์เรียกเก็บ 7,000',
            'เงินล่วงหน้าที่เหลือ: 3,000',
          ]),
          note('รายการทั้งสามไม่หักลบกันเอง ลูกค้าที่ขายน้ำมันให้คุณด้วยจะอยู่ในทั้งสองรายการพร้อมยอดทั้งสองฝั่ง'),
        ],
      },
      {
        heading: 'ปิดยอดค้างอย่างไร',
        blocks: [
          list([
            'ลูกค้าจ่ายเงิน: ในหน้าของออเดอร์แตะ "รับเงิน" หรือเพิ่มรายการใน "เงิน"',
            'คุณจ่ายร้านค้า: เปิดค่าใช้จ่ายที่ยังไม่จ่ายแล้วแตะ "จ่าย"',
            'คุณจ่ายพนักงาน: ใน "ตารางลงเวลาและค่าแรง" แตะ "จ่าย" ข้างชื่อ',
          ]),
          links(['money', 'payroll']),
        ],
      },
      {
        heading: 'ยอดค้างในวันที่ผ่านมา',
        blocks: [
          text('ที่ "หน้าหลัก" เลือกสัปดาห์หรือเดือนที่ผ่านมาแล้วแตะที่ยอดค้าง รายการจะเปิดตามที่เป็นอยู่ ณ สิ้นช่วงนั้น "ดูของวันนี้" จะกลับไปที่ยอดค้างปัจจุบัน'),
          links(['home']),
        ],
      },
    ],
  },
  ru: {
    title: 'Долги',
    summary: 'Кто кому должен сегодня: клиенты, магазины и сотрудники, каждый в своем списке.',
    sections: [
      {
        heading: 'Три списка',
        blocks: [
          list([
            '"Нам должны": по каждому клиенту начисленное минус полученное.',
            '"Мы должны": по каждому магазину или мастерской купленное минус оплаченное.',
            '"Мы должны сотрудникам": по каждому работнику подтвержденные дни табеля и премии минус выплаченное.',
          ]),
          text('Долг всегда считается одинаково: купленное, начисленное или заработанное минус оплаченное. К нему прибавляются старые долги, внесенные на начало учета.'),
        ],
      },
      {
        heading: 'Авансы',
        blocks: [
          text('Когда клиент заплатил больше, чем начислено, разница - это аванс. Он показан отдельной строкой и не уменьшает долги других клиентов. То же самое с вашим авансом магазину и с авансом сотруднику.'),
          example([
            'Клиент заплатил 10 000 до начала работы.',
            'В конце недели начислено 7 000.',
            'Остаток аванса: 3 000.',
          ]),
          note('Списки никогда не зачитываются друг против друга. Клиент, который еще и продает вам топливо, стоит в обоих списках с обеими суммами.'),
        ],
      },
      {
        heading: 'Как закрывается долг',
        blocks: [
          list([
            'Заплатил клиент: в карточке заказа нажмите "Получено" или добавьте платеж в "Деньги".',
            'Вы заплатили магазину: откройте неоплаченный расход и нажмите "Оплатить".',
            'Вы заплатили работнику: в "Табель и зарплата" нажмите "Выплатить" рядом с именем.',
          ]),
          links(['money', 'payroll']),
        ],
      },
      {
        heading: 'Долги на прошлый день',
        blocks: [
          text('На "Главная" выберите прошлую неделю или месяц и нажмите на долги. Список откроется таким, каким он был на конец этого периода. "Показать сегодня" возвращает к текущим долгам.'),
          links(['home']),
        ],
      },
    ],
  },
}
