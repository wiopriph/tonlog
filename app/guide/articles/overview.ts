import type { GuideArticle } from '../types'
import { links, list, note, steps, text } from '../types'

export const overview: GuideArticle = {
  slug: 'overview',
  group: 'start',
  icon: 'i-lucide-map',
  en: {
    title: 'How Tonlog works',
    summary: 'Tonlog replaces the notebook and the spreadsheet of a company that rents out heavy machines. One person copies the day\'s facts from the team chat, and at the end of the week the numbers are ready.',
    sections: [
      {
        heading: 'The idea in one minute',
        blocks: [
          text('Every day the team writes in the chat what the machines did and what was bought. Tonlog keeps these facts in order: work, purchases, money and the timesheet.'),
          text('From them it counts what each client owes, what each machine earned and cost, what the company owes to shops and workers, and how much money the company has.'),
          note('Tonlog does not guess. It shows only what was entered, so the numbers are as good as the records.'),
        ],
      },
      {
        heading: 'Step 1. Set up once',
        blocks: [
          steps([
            'Create the company: name, currency and time zone.',
            'Add the machines under the names your team uses in the chat.',
            'Add the employees with their daily rates.',
            'Add the clients and their orders: who pays, where and at what price.',
            'In "Settings" enter the day you start keeping the books and the money the company had that morning.',
          ]),
          links(['getting-started', 'machines', 'orders']),
        ],
      },
      {
        heading: 'Step 2. Every day',
        blocks: [
          text('Copy from the chat what happened during the day. It takes a few minutes.'),
          list([
            'Work: which machine worked, how many hours or trips, for which order.',
            'Expenses: what was bought, for how much and for which machine. Fuel with liters.',
            'Money: what the company received and what it paid.',
          ]),
          links(['work', 'expenses', 'money']),
        ],
      },
      {
        heading: 'Step 3. Once a week',
        blocks: [
          steps([
            'Open "Charge the week". Tonlog counts what each client has to pay for the work of the week. You check the amounts and confirm.',
            'Open "Timesheet and salary". The week is already filled in. You correct the exceptions, confirm and pay.',
            'Record the money the clients paid.',
          ]),
          links(['charges', 'payroll', 'debts']),
        ],
      },
      {
        heading: 'Step 4. Look at the result',
        blocks: [
          text('"Home" shows the week or the month on one screen: how much was charged to clients, how much was spent, the result, the money of the company, the debts, and a line for every machine.'),
          links(['home']),
        ],
      },
      {
        heading: 'When something is unclear',
        blocks: [
          text('Not sure about an amount, a date or a machine? Save the record with the "To clarify" mark. It is kept, but it is not counted in the totals until you fix it. "Home" reminds you about such records in the "To check" list.'),
        ],
      },
      {
        heading: 'Where everything is',
        blocks: [
          list([
            'On a phone the bar at the bottom has "Home", "Work", "Expenses", "Money" and "More". The other sections are under "More".',
            'On a computer all sections are in the menu on the left.',
            'Tonlog works in the browser. You can add it to the home screen of the phone like an app.',
          ]),
          links(['team']),
        ],
      },
    ],
  },
  th: {
    title: 'Tonlog ทำงานอย่างไร',
    summary: 'Tonlog ใช้แทนสมุดจดและตาราง Excel ของบริษัทที่ให้เช่าเครื่องจักรหนัก คนหนึ่งคนคัดลอกข้อมูลของแต่ละวันจากแชตของทีม พอสิ้นสัปดาห์ตัวเลขก็พร้อม',
    sections: [
      {
        heading: 'แนวคิดในหนึ่งนาที',
        blocks: [
          text('ทุกวันทีมงานเขียนในแชตว่าเครื่องจักรทำอะไรและซื้ออะไร Tonlog เก็บข้อมูลเหล่านี้ให้เป็นระเบียบ: งาน การซื้อ เงิน และตารางลงเวลา'),
          text('จากข้อมูลนี้ระบบคำนวณว่าลูกค้าแต่ละรายค้างเท่าไร เครื่องจักรแต่ละคันทำรายได้และมีค่าใช้จ่ายเท่าไร บริษัทค้างร้านค้าและพนักงานเท่าไร และบริษัทมีเงินเท่าไร'),
          note('Tonlog ไม่เดา ระบบแสดงเฉพาะสิ่งที่บันทึกไว้ ตัวเลขจึงถูกต้องเท่ากับข้อมูลที่บันทึก'),
        ],
      },
      {
        heading: 'ขั้นที่ 1 ตั้งค่าครั้งเดียว',
        blocks: [
          steps([
            'สร้างบริษัท: ชื่อ สกุลเงิน และเขตเวลา',
            'เพิ่มเครื่องจักรด้วยชื่อที่ทีมใช้เรียกในแชต',
            'เพิ่มพนักงานพร้อมค่าแรงรายวัน',
            'เพิ่มลูกค้าและออเดอร์: ใครจ่าย ทำงานที่ไหน ราคาเท่าไร',
            'ใน "การตั้งค่า" ใส่วันที่เริ่มบันทึกบัญชีและเงินที่บริษัทมีในเช้าวันนั้น',
          ]),
          links(['getting-started', 'machines', 'orders']),
        ],
      },
      {
        heading: 'ขั้นที่ 2 ทุกวัน',
        blocks: [
          text('คัดลอกจากแชตว่าวันนี้เกิดอะไรขึ้น ใช้เวลาไม่กี่นาที'),
          list([
            'งาน: เครื่องจักรคันไหนทำงาน กี่ชั่วโมงหรือกี่เที่ยว ของออเดอร์ไหน',
            'ค่าใช้จ่าย: ซื้ออะไร เท่าไร ให้เครื่องจักรคันไหน น้ำมันใส่จำนวนลิตรด้วย',
            'เงิน: บริษัทรับเงินอะไรและจ่ายเงินอะไร',
          ]),
          links(['work', 'expenses', 'money']),
        ],
      },
      {
        heading: 'ขั้นที่ 3 สัปดาห์ละครั้ง',
        blocks: [
          steps([
            'เปิด "เรียกเก็บประจำสัปดาห์" Tonlog คำนวณว่าลูกค้าแต่ละรายต้องจ่ายเท่าไรสำหรับงานของสัปดาห์ คุณตรวจยอดแล้วยืนยัน',
            'เปิด "ตารางลงเวลาและค่าแรง" สัปดาห์ถูกกรอกไว้ให้แล้ว คุณแก้เฉพาะวันที่ไม่ปกติ ยืนยัน แล้วจ่ายเงิน',
            'บันทึกเงินที่ลูกค้าจ่ายมา',
          ]),
          links(['charges', 'payroll', 'debts']),
        ],
      },
      {
        heading: 'ขั้นที่ 4 ดูผลลัพธ์',
        blocks: [
          text('"หน้าหลัก" แสดงสัปดาห์หรือเดือนในหน้าจอเดียว: เรียกเก็บจากลูกค้าเท่าไร ใช้จ่ายเท่าไร ผลลัพธ์ เงินของบริษัท ยอดค้าง และหนึ่งบรรทัดสำหรับเครื่องจักรแต่ละคัน'),
          links(['home']),
        ],
      },
      {
        heading: 'เมื่อมีอะไรไม่ชัดเจน',
        blocks: [
          text('ไม่แน่ใจเรื่องยอดเงิน วันที่ หรือเครื่องจักร? บันทึกรายการพร้อมเครื่องหมาย "ต้องตรวจสอบ" รายการจะถูกเก็บไว้ แต่ยังไม่นับในยอดรวมจนกว่าคุณจะแก้ "หน้าหลัก" จะเตือนเรื่องรายการเหล่านี้ในรายการ "ต้องตรวจ"'),
        ],
      },
      {
        heading: 'ทุกอย่างอยู่ที่ไหน',
        blocks: [
          list([
            'บนโทรศัพท์ แถบด้านล่างมี "หน้าหลัก" "งาน" "ค่าใช้จ่าย" "เงิน" และ "เพิ่มเติม" ส่วนอื่น ๆ อยู่ใน "เพิ่มเติม"',
            'บนคอมพิวเตอร์ ทุกส่วนอยู่ในเมนูด้านซ้าย',
            'Tonlog ทำงานในเบราว์เซอร์ คุณเพิ่มไว้ที่หน้าจอหลักของโทรศัพท์ได้เหมือนแอป',
          ]),
          links(['team']),
        ],
      },
    ],
  },
  ru: {
    title: 'Как устроен Tonlog',
    summary: 'Tonlog заменяет тетрадь и таблицу компании, которая сдает в аренду тяжелую технику. Один человек переносит факты дня из чата команды, и к концу недели цифры готовы.',
    sections: [
      {
        heading: 'Идея за одну минуту',
        blocks: [
          text('Каждый день команда пишет в чат, что делала техника и что купили. Tonlog держит эти факты в порядке: работа, покупки, деньги и табель.'),
          text('По ним он считает, сколько должен каждый клиент, сколько заработала и во сколько обошлась каждая машина, сколько компания должна магазинам и работникам и сколько у компании денег.'),
          note('Tonlog ничего не додумывает. Он показывает только то, что внесено, поэтому цифры точны настолько, насколько точны записи.'),
        ],
      },
      {
        heading: 'Шаг 1. Настроить один раз',
        blocks: [
          steps([
            'Создайте компанию: название, валюта и часовой пояс.',
            'Добавьте технику под теми названиями, которыми ее зовет команда в чате.',
            'Добавьте сотрудников с дневными ставками.',
            'Добавьте клиентов и их заказы: кто платит, где и по какой цене.',
            'В "Настройки" укажите день, с которого начинаете учет, и деньги, которые были у компании в то утро.',
          ]),
          links(['getting-started', 'machines', 'orders']),
        ],
      },
      {
        heading: 'Шаг 2. Каждый день',
        blocks: [
          text('Перенесите из чата то, что произошло за день. Это занимает несколько минут.'),
          list([
            'Работа: какая машина работала, сколько часов или рейсов, по какому заказу.',
            'Расходы: что купили, за сколько и для какой машины. Топливо с литрами.',
            'Деньги: что компания получила и что заплатила.',
          ]),
          links(['work', 'expenses', 'money']),
        ],
      },
      {
        heading: 'Шаг 3. Раз в неделю',
        blocks: [
          steps([
            'Откройте "Начислить за неделю". Tonlog считает, сколько каждый клиент должен заплатить за работу недели. Вы проверяете суммы и подтверждаете.',
            'Откройте "Табель и зарплата". Неделя уже заполнена. Вы правите исключения, подтверждаете и выплачиваете.',
            'Запишите деньги, которые заплатили клиенты.',
          ]),
          links(['charges', 'payroll', 'debts']),
        ],
      },
      {
        heading: 'Шаг 4. Смотреть результат',
        blocks: [
          text('"Главная" показывает неделю или месяц на одном экране: сколько начислено клиентам, сколько потрачено, результат, деньги компании, долги и строку по каждой машине.'),
          links(['home']),
        ],
      },
      {
        heading: 'Когда что-то непонятно',
        blocks: [
          text('Не уверены в сумме, дате или машине? Сохраните запись с отметкой "Уточнить". Она сохранится, но не будет считаться в итогах, пока вы ее не исправите. "Главная" напоминает о таких записях в списке "Проверить".'),
        ],
      },
      {
        heading: 'Где что находится',
        blocks: [
          list([
            'На телефоне в нижней панели есть "Главная", "Работа", "Расходы", "Деньги" и "Еще". Остальные разделы находятся в "Еще".',
            'На компьютере все разделы находятся в меню слева.',
            'Tonlog работает в браузере. Его можно добавить на главный экран телефона как приложение.',
          ]),
          links(['team']),
        ],
      },
    ],
  },
}
