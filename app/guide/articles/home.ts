import type { GuideArticle } from '../types'
import { example, links, list, note, text } from '../types'

export const home: GuideArticle = {
  slug: 'home',
  group: 'result',
  icon: 'i-lucide-house',
  appLink: '/app',
  en: {
    title: 'Home',
    summary: 'The week or the month of the company on one screen. Every number opens the records behind it.',
    sections: [
      {
        heading: 'Choose the period',
        blocks: [
          text('Switch between "Week" and "Month" and move with the arrows. A week runs from Monday to Sunday. All blocks below show the chosen period.'),
        ],
      },
      {
        heading: 'Result for the period',
        blocks: [
          list([
            'The large number at the top is the result: charged minus purchases and salary. A loss is shown in red.',
            '"Charged to clients": the charges dated in the period.',
            '"Purchases and bills": the expenses of the period, with the liters of fuel.',
            '"Salary": the confirmed days of the timesheet.',
          ]),
          example([
            'Charged to clients: 120,000.',
            'Purchases and bills: 45,000. Salary: 20,000.',
            'Result: 55,000.',
          ]),
          note('This is the result after the recorded expenses. Taxes, wear of the machines and buying machines are not in it.'),
        ],
      },
      {
        heading: 'To check',
        blocks: [
          text('Under the result is the list of things that are not finished. It does not depend on the period. Tap a line to open the records.'),
          list([
            'Work, expenses, payments and charges marked "To clarify".',
            '"Work not charged to a client": work older than a week, or work of a completed order, that is still not charged.',
            '"Timesheet days not confirmed": past working days that are not confirmed yet.',
            'A reminder to set the start date and the money at the start.',
          ]),
          note('When the list is empty, the block is hidden: everything is in order.'),
        ],
      },
      {
        heading: 'Money and debts',
        blocks: [
          text('"Company money today" is the money of the company; under it is what was received and paid in the period. For a past period it is the money at the end of that period. Below are the debts on the same day: "They owe us", "We owe" and "We owe employees". Every line opens its records.'),
          links(['money', 'debts']),
        ],
      },
      {
        heading: 'Machines in the period',
        blocks: [
          text('One line for every machine: days with work, hours, trips, charged, expenses, expenses per day of work and the result. On a phone it is a list, sorted with the button next to the title; on a computer it is a table.'),
          list([
            'A day without work is a day of downtime.',
            'Tap a machine to open its card for the same period. On a computer a sum in the table opens the charges or the expenses of the machine.',
            'Charges without a machine and shared expenses are shown as separate lines, so the machines add up to the result of the company.',
          ]),
          links(['machines']),
        ],
      },
      {
        heading: 'The "+" button',
        blocks: [
          text('The "+" button opens "What to add": work, an expense, a photo of a receipt or a payment.'),
        ],
      },
    ],
  },
  th: {
    title: 'หน้าหลัก',
    summary: 'สัปดาห์หรือเดือนของบริษัทในหน้าจอเดียว ตัวเลขทุกตัวเปิดดูรายการที่อยู่เบื้องหลังได้',
    sections: [
      {
        heading: 'เลือกช่วงเวลา',
        blocks: [
          text('สลับระหว่าง "สัปดาห์" กับ "เดือน" และเลื่อนด้วยลูกศร สัปดาห์เริ่มวันจันทร์ถึงวันอาทิตย์ ทุกส่วนด้านล่างแสดงช่วงเวลาที่เลือก'),
        ],
      },
      {
        heading: 'ผลลัพธ์ในช่วงนี้',
        blocks: [
          list([
            'ตัวเลขใหญ่ด้านบนคือผลลัพธ์: ยอดเรียกเก็บลบด้วยการซื้อและค่าแรง ถ้าขาดทุนจะแสดงเป็นสีแดง',
            '"เรียกเก็บจากลูกค้า": รายการเรียกเก็บที่ลงวันที่ในช่วงนี้',
            '"ซื้อและบิล": ค่าใช้จ่ายของช่วงนี้ พร้อมจำนวนลิตรน้ำมัน',
            '"ค่าแรง": วันที่ยืนยันแล้วในตารางลงเวลา',
          ]),
          example([
            'เรียกเก็บจากลูกค้า: 120,000',
            'ซื้อและบิล: 45,000 ค่าแรง: 20,000',
            'ผลลัพธ์: 55,000',
          ]),
          note('นี่คือผลลัพธ์หลังหักค่าใช้จ่ายที่บันทึกไว้ ยังไม่รวมภาษี ค่าเสื่อมของเครื่องจักร และการซื้อเครื่องจักร'),
        ],
      },
      {
        heading: 'ต้องตรวจ',
        blocks: [
          text('ใต้ผลลัพธ์คือรายการของสิ่งที่ยังทำไม่เสร็จ ไม่ขึ้นกับช่วงเวลาที่เลือก แตะที่บรรทัดเพื่อเปิดรายการ'),
          list([
            'งาน ค่าใช้จ่าย รายการเงิน และรายการเรียกเก็บที่มีเครื่องหมาย "ต้องตรวจสอบ"',
            '"งานที่ยังไม่ได้เรียกเก็บจากลูกค้า": งานที่เก่ากว่าหนึ่งสัปดาห์ หรืองานของออเดอร์ที่เสร็จแล้ว ที่ยังไม่ได้เรียกเก็บ',
            '"วันในตารางลงเวลาที่ยังไม่ยืนยัน": วันทำงานที่ผ่านมาแล้วแต่ยังไม่ได้ยืนยัน',
            'คำเตือนให้ตั้งวันเริ่มต้นและเงินตั้งต้น',
          ]),
          note('เมื่อรายการว่าง ส่วนนี้จะถูกซ่อน: ทุกอย่างเรียบร้อย'),
        ],
      },
      {
        heading: 'เงินและยอดค้าง',
        blocks: [
          text('"เงินของบริษัทวันนี้" คือเงินของบริษัท ใต้ยอดนี้คือยอดที่รับและจ่ายในช่วงนี้ สำหรับช่วงที่ผ่านไปแล้วจะเป็นเงิน ณ สิ้นช่วงนั้น ด้านล่างคือยอดค้างในวันเดียวกัน: "เขาค้างเรา" "เราค้างเขา" และ "เราค้างพนักงาน" แตะที่บรรทัดเพื่อเปิดรายการ'),
          links(['money', 'debts']),
        ],
      },
      {
        heading: 'เครื่องจักรในช่วงนี้',
        blocks: [
          text('หนึ่งบรรทัดสำหรับเครื่องจักรแต่ละคัน: วันที่มีงาน ชั่วโมง เที่ยว ยอดเรียกเก็บ ค่าใช้จ่าย ค่าใช้จ่ายต่อวันทำงาน และผลลัพธ์ บนโทรศัพท์เป็นรายการที่เรียงลำดับได้ด้วยปุ่มข้างหัวข้อ บนคอมพิวเตอร์เป็นตาราง'),
          list([
            'วันที่ไม่มีงานคือวันที่เครื่องจักรว่าง',
            'แตะที่เครื่องจักรเพื่อเปิดหน้าของมันในช่วงเดียวกัน บนคอมพิวเตอร์ ยอดเงินในตารางจะเปิดรายการเรียกเก็บหรือค่าใช้จ่ายของเครื่องจักรคันนั้น',
            'รายการเรียกเก็บที่ไม่ระบุเครื่องจักรและค่าใช้จ่ายรวมแสดงเป็นบรรทัดแยก ทำให้ยอดของเครื่องจักรรวมกันได้เท่ากับผลลัพธ์ของบริษัท',
          ]),
          links(['machines']),
        ],
      },
      {
        heading: 'ปุ่ม "+"',
        blocks: [
          text('ปุ่ม "+" เปิด "เพิ่มอะไร": งาน ค่าใช้จ่าย ถ่ายรูปใบเสร็จ หรือรายการเงิน'),
        ],
      },
    ],
  },
  ru: {
    title: 'Главная',
    summary: 'Неделя или месяц компании на одном экране. Каждая цифра открывает записи, из которых она сложилась.',
    sections: [
      {
        heading: 'Выберите период',
        blocks: [
          text('Переключайтесь между "Неделя" и "Месяц" и листайте стрелками. Неделя идет с понедельника по воскресенье. Все блоки ниже показывают выбранный период.'),
        ],
      },
      {
        heading: 'Результат за период',
        blocks: [
          list([
            'Крупное число сверху - это результат: начислено минус покупки и зарплата. Убыток показан красным.',
            '"Начислено клиентам": начисления с датой в этом периоде.',
            '"Покупки и счета": расходы периода, с литрами топлива.',
            '"Зарплата": подтвержденные дни табеля.',
          ]),
          example([
            'Начислено клиентам: 120 000.',
            'Покупки и счета: 45 000. Зарплата: 20 000.',
            'Результат: 55 000.',
          ]),
          note('Это результат после записанных расходов. Налоги, износ техники и покупка техники сюда не входят.'),
        ],
      },
      {
        heading: 'Проверить',
        blocks: [
          text('Под результатом находится список того, что не доделано. От периода он не зависит. Нажмите на строку, чтобы открыть записи.'),
          list([
            'Работа, расходы, платежи и начисления с отметкой "Уточнить".',
            '"Работа, не начисленная клиенту": работа старше недели или работа завершенного заказа, которая все еще не начислена.',
            '"Неподтвержденные дни табеля": прошедшие рабочие дни, которые еще не подтверждены.',
            'Напоминание указать дату начала и деньги на начало.',
          ]),
          note('Когда список пуст, блок скрыт: все в порядке.'),
        ],
      },
      {
        heading: 'Деньги и долги',
        blocks: [
          text('"Деньги компании сегодня" - это деньги компании; под ними видно, сколько получено и выплачено за период. Для прошлого периода это деньги на его конец. Ниже долги на тот же день: "Нам должны", "Мы должны" и "Мы должны сотрудникам". Каждая строка открывает свои записи.'),
          links(['money', 'debts']),
        ],
      },
      {
        heading: 'Техника за период',
        blocks: [
          text('По одной строке на каждую машину: дни с работой, часы, рейсы, начислено, расходы, расходы на день работы и результат. На телефоне это список, который сортируется кнопкой рядом с заголовком; на компьютере это таблица.'),
          list([
            'День без работы - это день простоя.',
            'Нажмите на машину, чтобы открыть ее карточку за тот же период. На компьютере сумма в таблице открывает начисления или расходы этой машины.',
            'Начисления без машины и общие расходы показаны отдельными строками, поэтому машины в сумме дают результат компании.',
          ]),
          links(['machines']),
        ],
      },
      {
        heading: 'Кнопка "+"',
        blocks: [
          text('Кнопка "+" открывает "Что добавить": работа, расход, фото чека или платеж.'),
        ],
      },
    ],
  },
}
