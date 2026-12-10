import type { GuideArticle } from '../types'
import { example, links, list, note, steps, text } from '../types'

export const payroll: GuideArticle = {
  slug: 'payroll',
  group: 'money',
  icon: 'i-lucide-calendar-check',
  appLink: '/app/payroll',
  en: {
    title: 'Timesheet and salary',
    summary: 'Who worked on which day, and how much the company owes each worker.',
    sections: [
      {
        heading: 'Employees',
        blocks: [
          text('Open "More", then "Employees", and add every worker with a name and a daily rate. Workers do not sign in to Tonlog: you keep their timesheet.'),
          text('If the company already owed a worker on the day you started keeping the books here, enter it in the card as the old debt.'),
        ],
      },
      {
        heading: 'The week is already filled in',
        blocks: [
          text('Open "More", then "Timesheet and salary". The week opens with Monday to Saturday marked as worked for every employee. You only correct the exceptions.'),
          text('Tap a day to change it:'),
          list([
            '"Worked" and "Ready, no orders" are paid by the daily rate.',
            '"Sick", "Time off" and "Day off" are not paid.',
            '"Other amount" is for a part of a day, a paid absence or a special arrangement: you type the amount.',
            'The bonus is a separate field. A weekly bonus is entered once, usually on Saturday.',
          ]),
        ],
      },
      {
        heading: 'Confirm',
        blocks: [
          steps([
            'Check the week. Days with a dashed frame are not confirmed yet and are not counted anywhere.',
            'Tap "Confirm the week". Every day up to today is confirmed with its amount.',
            'From this moment the days are counted in the salary and in what the company owes the worker.',
          ]),
          note('A confirmed day keeps its amount even if the daily rate changes later. To count it again with the new rate, open the day and tap "Reopen".'),
          text('A day in the future can be marked, but not confirmed.'),
        ],
      },
      {
        heading: 'Pay',
        blocks: [
          text('Under the table every employee has a line with what the company owes them and a "Pay" button. It opens a payment with the employee and the amount already filled in.'),
          example([
            'Daily rate 700, six days confirmed, bonus 300: earned 4,500.',
            'Advance paid on Wednesday: 1,000.',
            'On Saturday the company owes 3,500.',
          ]),
          text('If you pay more than is owed, the difference is shown as an advance to the employee and is worked off in the following days.'),
          links(['money', 'debts']),
        ],
      },
    ],
  },
  th: {
    title: 'ตารางลงเวลาและค่าแรง',
    summary: 'ใครทำงานวันไหน และบริษัทค้างค่าแรงพนักงานแต่ละคนเท่าไร',
    sections: [
      {
        heading: 'พนักงาน',
        blocks: [
          text('เปิด "เพิ่มเติม" แล้วเปิด "พนักงาน" เพิ่มพนักงานทุกคนพร้อมชื่อและค่าแรงรายวัน พนักงานไม่ต้องเข้าสู่ระบบ Tonlog: คุณเป็นคนลงเวลาให้'),
          text('ถ้าบริษัทค้างค่าแรงพนักงานอยู่แล้วในวันที่เริ่มบันทึกบัญชีที่นี่ ให้ใส่ในหน้าของพนักงานเป็นยอดค้างเก่า'),
        ],
      },
      {
        heading: 'สัปดาห์ถูกกรอกไว้ให้แล้ว',
        blocks: [
          text('เปิด "เพิ่มเติม" แล้วเปิด "ตารางลงเวลาและค่าแรง" สัปดาห์จะเปิดขึ้นโดยวันจันทร์ถึงวันเสาร์ถูกลงเป็นทำงานให้พนักงานทุกคน คุณแก้เฉพาะวันที่ไม่ปกติ'),
          text('แตะที่วันเพื่อแก้ไข:'),
          list([
            '"ทำงาน" และ "พร้อมทำงาน ไม่มีงาน" จ่ายตามค่าแรงรายวัน',
            '"ป่วย" "ลา" และ "วันหยุด" ไม่จ่าย',
            '"จำนวนเงินอื่น" ใช้กับการทำงานไม่เต็มวัน การหยุดที่ได้ค่าแรง หรือข้อตกลงพิเศษ: คุณพิมพ์ยอดเงินเอง',
            'โบนัสเป็นช่องแยก โบนัสประจำสัปดาห์ใส่ครั้งเดียว ปกติใส่วันเสาร์',
          ]),
        ],
      },
      {
        heading: 'ยืนยัน',
        blocks: [
          steps([
            'ตรวจสัปดาห์ วันที่มีกรอบเส้นประยังไม่ได้ยืนยันและยังไม่ถูกนับที่ไหนเลย',
            'แตะ "ยืนยันทั้งสัปดาห์" ทุกวันจนถึงวันนี้จะถูกยืนยันพร้อมยอดเงินของวันนั้น',
            'ตั้งแต่ตอนนี้ วันเหล่านั้นจะถูกนับในค่าแรงและในยอดที่บริษัทค้างพนักงาน',
          ]),
          note('วันที่ยืนยันแล้วจะคงยอดเงินเดิมไว้ แม้ค่าแรงรายวันจะเปลี่ยนภายหลัง ถ้าจะคิดใหม่ด้วยค่าแรงใหม่ ให้เปิดวันนั้นแล้วแตะ "เปิดแก้ไขใหม่"'),
          text('วันในอนาคตลงสถานะได้ แต่ยืนยันไม่ได้'),
        ],
      },
      {
        heading: 'จ่ายเงิน',
        blocks: [
          text('ใต้ตารางมีบรรทัดของพนักงานแต่ละคน แสดงยอดที่บริษัทค้างและปุ่ม "จ่าย" ปุ่มนี้เปิดรายการจ่ายเงินที่ใส่ชื่อพนักงานและยอดเงินไว้ให้แล้ว'),
          example([
            'ค่าแรงรายวัน 700 ยืนยันหกวัน โบนัส 300: ได้ 4,500',
            'เบิกล่วงหน้าวันพุธ: 1,000',
            'วันเสาร์บริษัทค้าง 3,500',
          ]),
          text('ถ้าจ่ายมากกว่ายอดที่ค้าง ส่วนต่างจะแสดงเป็นเงินล่วงหน้าของพนักงาน และจะถูกหักจากวันทำงานถัดไป'),
          links(['money', 'debts']),
        ],
      },
    ],
  },
  ru: {
    title: 'Табель и зарплата',
    summary: 'Кто в какой день работал и сколько компания должна каждому работнику.',
    sections: [
      {
        heading: 'Сотрудники',
        blocks: [
          text('Откройте "Еще", потом "Сотрудники", и добавьте каждого работника с именем и дневной ставкой. Работники в Tonlog не входят: табель за них ведете вы.'),
          text('Если компания уже была должна работнику в день, когда вы начали вести учет здесь, внесите это в карточке как старый долг.'),
        ],
      },
      {
        heading: 'Неделя уже заполнена',
        blocks: [
          text('Откройте "Еще", потом "Табель и зарплата". Неделя открывается так, что с понедельника по субботу у каждого сотрудника стоит "Работал". Вы правите только исключения.'),
          text('Нажмите на день, чтобы изменить его:'),
          list([
            '"Работал" и "Готов, заказов нет" оплачиваются по дневной ставке.',
            '"Болел", "Отгул" и "Выходной" не оплачиваются.',
            '"Другая сумма" нужна для неполного дня, оплачиваемого отсутствия или особой договоренности: сумму вводите вы.',
            'Премия - это отдельное поле. Недельная премия вносится один раз, обычно в субботу.',
          ]),
        ],
      },
      {
        heading: 'Подтвердить',
        blocks: [
          steps([
            'Проверьте неделю. Дни с пунктирной рамкой еще не подтверждены и нигде не считаются.',
            'Нажмите "Подтвердить неделю". Каждый день до сегодняшнего подтверждается со своей суммой.',
            'С этого момента дни считаются в зарплате и в том, что компания должна работнику.',
          ]),
          note('Подтвержденный день сохраняет свою сумму, даже если дневная ставка потом изменится. Чтобы пересчитать его по новой ставке, откройте день и нажмите "Открыть заново".'),
          text('День в будущем можно отметить, но нельзя подтвердить.'),
        ],
      },
      {
        heading: 'Выплатить',
        blocks: [
          text('Под таблицей у каждого сотрудника есть строка с тем, сколько компания ему должна, и кнопка "Выплатить". Она открывает платеж, в котором сотрудник и сумма уже подставлены.'),
          example([
            'Дневная ставка 700, подтверждено шесть дней, премия 300: заработано 4 500.',
            'Аванс, выплаченный в среду: 1 000.',
            'В субботу компания должна 3 500.',
          ]),
          text('Если выплатить больше, чем компания должна, разница показывается как аванс сотруднику и отрабатывается в следующие дни.'),
          links(['money', 'debts']),
        ],
      },
    ],
  },
}
