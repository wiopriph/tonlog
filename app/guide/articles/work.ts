import type { GuideArticle } from '../types'
import { links, list, note, steps, text } from '../types'

export const work: GuideArticle = {
  slug: 'work',
  group: 'daily',
  icon: 'i-lucide-calendar-days',
  appLink: '/app/work',
  en: {
    title: 'Work',
    summary: 'What each machine did each day: hours or trips. This is the base for charging the clients.',
    sections: [
      {
        heading: 'The day and the week',
        blocks: [
          text('Open "Work". It opens on today: the strip of days at the top, then the machines with work, and below them the machines without work with a "+" to add it.'),
          text('Switch to "Week" to see a table: the rows are the machines, the columns are the days. A cell shows the hours and the trips; tap it to add work or to open the day. The arrows move to the previous and the next week.'),
        ],
      },
      {
        heading: 'Add a work entry',
        blocks: [
          steps([
            'Choose the date and the machine.',
            'Choose the order if you already know it. It is optional: the order can also be set later, when you charge the client.',
            'Enter the work. "From - to" is for the start and the end, with several intervals if the machine moved between sites. "Total time" is for when only the hours are known. "Trips" is for trucks.',
            'The place and the description are optional. If the work came to you as a message, paste it into "Original message" to keep the proof.',
            'Tap "Save", or "Save and add" to enter the next machine at once.',
          ]),
          note('Enter the net working time. Lunch is not subtracted again.'),
        ],
      },
      {
        heading: 'Faster entry',
        blocks: [
          list([
            'In the "Day" view, "Repeat previous day" copies the entries of the latest day with work into an empty day. You then change only what differs.',
            'When an order is chosen, its place is filled in by itself.',
            'One machine cannot have two entries at the same time on the same day: Tonlog warns about the overlap.',
          ]),
        ],
      },
      {
        heading: 'When something is unclear',
        blocks: [
          text('Turn on "To clarify" and save. The entry is kept, but it is not counted in the totals and is not offered for charging. It is shown in yellow, and "Home" reminds you about it.'),
        ],
      },
      {
        heading: 'Work that is already charged',
        blocks: [
          text('After the work is charged to the client, its machine, date, amount of work and order are locked. To change them, open the charge and take the entry out of it first. The place and the description can always be changed.'),
          links(['orders', 'charges']),
        ],
      },
    ],
  },
  th: {
    title: 'งาน',
    summary: 'เครื่องจักรแต่ละคันทำอะไรในแต่ละวัน: ชั่วโมงหรือเที่ยว นี่คือฐานสำหรับการเรียกเก็บเงินจากลูกค้า',
    sections: [
      {
        heading: 'วันและสัปดาห์',
        blocks: [
          text('เปิด "งาน" หน้าจอจะเปิดที่วันนี้: แถบวันอยู่ด้านบน ถัดมาคือเครื่องจักรที่มีงาน และด้านล่างคือเครื่องจักรที่ยังไม่มีงาน พร้อมปุ่ม "+" สำหรับเพิ่มงาน'),
          text('สลับเป็น "สัปดาห์" เพื่อดูตาราง: แถวคือเครื่องจักร คอลัมน์คือวัน แต่ละช่องแสดงชั่วโมงและเที่ยว แตะที่ช่องเพื่อเพิ่มงานหรือเปิดดูวันนั้น ลูกศรใช้เลื่อนไปสัปดาห์ก่อนหน้าและสัปดาห์ถัดไป'),
        ],
      },
      {
        heading: 'เพิ่มรายการงาน',
        blocks: [
          steps([
            'เลือกวันที่และเครื่องจักร',
            'เลือกออเดอร์ถ้ารู้อยู่แล้ว ไม่บังคับ: กำหนดออเดอร์ทีหลังตอนเรียกเก็บจากลูกค้าก็ได้',
            'ใส่งาน "เริ่ม - เลิก" ใช้ใส่เวลาเริ่มและเวลาเลิก ใส่ได้หลายช่วงถ้าเครื่องจักรย้ายหน้างาน "เวลารวม" ใช้เมื่อรู้แค่จำนวนชั่วโมง "เที่ยว" ใช้กับรถบรรทุก',
            'หน้างานและคำอธิบายไม่บังคับ ถ้างานถูกส่งมาเป็นข้อความ ให้วางลงใน "ข้อความต้นฉบับ" เพื่อเก็บไว้เป็นหลักฐาน',
            'แตะ "บันทึก" หรือ "บันทึกและเพิ่ม" เพื่อใส่เครื่องจักรคันถัดไปทันที',
          ]),
          note('ใส่เวลาทำงานสุทธิ ระบบจะไม่หักเวลาพักเที่ยงซ้ำอีก'),
        ],
      },
      {
        heading: 'บันทึกให้เร็วขึ้น',
        blocks: [
          list([
            'ในมุมมอง "วัน" ปุ่ม "ทำซ้ำวันก่อนหน้า" คัดลอกรายการของวันล่าสุดที่มีงานมาใส่ในวันที่ยังว่าง แล้วคุณแก้เฉพาะส่วนที่ต่างกัน',
            'เมื่อเลือกออเดอร์ หน้างานของออเดอร์จะถูกใส่ให้เอง',
            'เครื่องจักรคันเดียวมีสองรายการในเวลาเดียวกันของวันเดียวกันไม่ได้: Tonlog จะเตือนเมื่อเวลาซ้อนกัน',
          ]),
        ],
      },
      {
        heading: 'เมื่อมีอะไรไม่ชัดเจน',
        blocks: [
          text('เปิด "ต้องตรวจสอบ" แล้วบันทึก รายการจะถูกเก็บไว้ แต่ไม่นับในยอดรวมและไม่ถูกเสนอให้เรียกเก็บ รายการจะแสดงเป็นสีเหลือง และ "หน้าหลัก" จะเตือนให้'),
        ],
      },
      {
        heading: 'งานที่เรียกเก็บแล้ว',
        blocks: [
          text('หลังจากเรียกเก็บงานจากลูกค้าแล้ว เครื่องจักร วันที่ ปริมาณงาน และออเดอร์ของรายการจะถูกล็อก ถ้าจะแก้ ให้เปิดรายการเรียกเก็บแล้วนำรายการงานออกก่อน ส่วนหน้างานและคำอธิบายแก้ได้เสมอ'),
          links(['orders', 'charges']),
        ],
      },
    ],
  },
  ru: {
    title: 'Работа',
    summary: 'Что каждая машина делала каждый день: часы или рейсы. Это основа для начисления клиентам.',
    sections: [
      {
        heading: 'День и неделя',
        blocks: [
          text('Откройте "Работа". Экран открывается на сегодняшнем дне: сверху полоска дней, ниже машины с работой, под ними машины без работы с кнопкой "+".'),
          text('Переключите на "Неделя", чтобы увидеть таблицу: строки - это машины, столбцы - дни. В ячейке видны часы и рейсы; нажмите на нее, чтобы добавить работу или открыть день. Стрелки переходят к предыдущей и следующей неделе.'),
        ],
      },
      {
        heading: 'Добавить запись о работе',
        blocks: [
          steps([
            'Выберите дату и машину.',
            'Выберите заказ, если уже знаете его. Это необязательно: заказ можно указать и позже, когда будете начислять клиенту.',
            'Внесите работу. "С - по" подходит для начала и конца, с несколькими интервалами, если машина переезжала между объектами. "Общее время" подходит, когда известны только часы. "Рейсы" подходит для грузовиков.',
            'Место и описание необязательны. Если о работе вам написали сообщением, вставьте его в "Исходное сообщение", чтобы сохранить подтверждение.',
            'Нажмите "Сохранить" или "Сохранить и еще", чтобы сразу внести следующую машину.',
          ]),
          note('Вносите чистое рабочее время. Обед повторно не вычитается.'),
        ],
      },
      {
        heading: 'Как вносить быстрее',
        blocks: [
          list([
            'В виде "День" кнопка "Повторить предыдущий день" копирует записи последнего дня с работой в пустой день. После этого вы меняете только то, что отличается.',
            'Когда выбран заказ, его место подставляется само.',
            'У одной машины не может быть двух записей в одно время в один день: Tonlog предупреждает о пересечении.',
          ]),
        ],
      },
      {
        heading: 'Когда что-то непонятно',
        blocks: [
          text('Включите "Уточнить" и сохраните. Запись сохранится, но не будет считаться в итогах и не будет предлагаться к начислению. Она показана желтым, и "Главная" о ней напоминает.'),
        ],
      },
      {
        heading: 'Работа, которая уже начислена',
        blocks: [
          text('После того как работа начислена клиенту, ее машина, дата, объем работы и заказ закрыты от изменений. Чтобы изменить их, откройте начисление и сначала уберите запись из него. Место и описание можно менять всегда.'),
          links(['orders', 'charges']),
        ],
      },
    ],
  },
}
