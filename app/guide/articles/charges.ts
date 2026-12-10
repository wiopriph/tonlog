import type { GuideArticle } from '../types'
import { example, links, list, note, steps, text } from '../types'

export const charges: GuideArticle = {
  slug: 'charges',
  group: 'clients',
  icon: 'i-lucide-receipt-text',
  appLink: '/app/charges/week',
  en: {
    title: 'Charging the client',
    summary: 'A charge is the amount the client has to pay for the work. Work becomes the debt of the client only after it is charged.',
    sections: [
      {
        heading: 'Charge the week',
        blocks: [
          steps([
            'Open "More", then "Charge the week", and choose the week.',
            'Under "Ready to charge" there is one block for every order and machine with work in that week. Tonlog has already counted the quantity and the amount from the work entries; a machine with its own rate in the order is counted by that rate.',
            'Check the lines. If you agreed something else with the client, change the quantity, the rate or the amount, and write the reason in "Why it differs from the calculation".',
            'Tap "Charge the chosen" at the bottom; the total of the chosen is shown above the button. The charges are created, and the debts of the clients grow by these amounts.',
          ]),
          note('Charging the same week again offers nothing: every work entry can be in one charge only.'),
        ],
      },
      {
        heading: 'What is not charged by itself',
        blocks: [
          list([
            '"Work without an order": choose an order for each entry, and it moves to the lines above.',
            '"Charged by hand": fixed prices with something left to charge, and work that does not fit the way its machine is paid, for example trips of a machine paid by the hour. Open the charge and set the amount yourself. If a truck is always paid by the trip, give it its own rate in the order.',
            'Entries marked "To clarify" are not offered. Clarify them first.',
          ]),
        ],
      },
      {
        heading: 'How the quantity is counted',
        blocks: [
          example([
            'By the hour: two visits of 40 minutes in one day, rounding to 30 minutes. 80 minutes become 1.5 hours.',
            'By the week: two days of work at 12,000 per week. Two sixths of the week, 4,000.',
            'By the day: work on Monday, Tuesday and Thursday. Three days.',
          ]),
          text('The work entries keep the real minutes. Rounding is applied only in the charge.'),
        ],
      },
      {
        heading: 'One charge by hand',
        blocks: [
          text('In the card of an order tap "Charge". Choose the machine and the dates, tick the work entries, check the amount and save.'),
          list([
            'Use it for a fixed price, for delivery, dumping fees and other extras: choose "Fixed price", type the amount and describe it in the note.',
            '"Date" at the end of the form is the day from which the client owes the amount.',
            'For a fixed price on two machines make two charges, one for each machine. The card of the order shows how much of the agreed total is charged.',
          ]),
        ],
      },
      {
        heading: 'Look through and correct',
        blocks: [
          text('"Charges" under "More" lists all charges of a week or a month, with the filters "To clarify", machine and client.'),
          text('Open a charge to change it or delete it. After deleting, its work entries are not charged again and the debt of the client is recalculated.'),
          links(['orders', 'debts']),
        ],
      },
    ],
  },
  th: {
    title: 'การเรียกเก็บจากลูกค้า',
    summary: 'รายการเรียกเก็บคือยอดที่ลูกค้าต้องจ่ายสำหรับงาน งานจะกลายเป็นยอดค้างของลูกค้าก็ต่อเมื่อเรียกเก็บแล้ว',
    sections: [
      {
        heading: 'เรียกเก็บประจำสัปดาห์',
        blocks: [
          steps([
            'เปิด "เพิ่มเติม" แล้วเปิด "เรียกเก็บประจำสัปดาห์" และเลือกสัปดาห์',
            'ใต้หัวข้อ "พร้อมเรียกเก็บ" มีหนึ่งบล็อกสำหรับแต่ละออเดอร์และเครื่องจักรที่มีงานในสัปดาห์นั้น Tonlog คำนวณจำนวนและยอดเงินจากรายการงานไว้ให้แล้ว ถ้าเครื่องจักรมีราคาของตัวเองในออเดอร์ จะคำนวณตามราคานั้น',
            'ตรวจแต่ละบรรทัด ถ้าตกลงกับลูกค้าไว้ต่างจากนี้ ให้แก้จำนวน ราคา หรือยอดเงิน แล้วเขียนเหตุผลในช่อง "ทำไมไม่ตรงกับที่คำนวณ"',
            'แตะ "เรียกเก็บรายการที่เลือก" ที่ด้านล่าง ยอดรวมของรายการที่เลือกแสดงอยู่เหนือปุ่ม รายการเรียกเก็บจะถูกสร้าง และยอดค้างของลูกค้าเพิ่มขึ้นตามยอดเหล่านี้',
          ]),
          note('เรียกเก็บสัปดาห์เดิมซ้ำจะไม่มีอะไรให้เรียกเก็บ: รายการงานหนึ่งรายการอยู่ได้ในรายการเรียกเก็บเดียวเท่านั้น'),
        ],
      },
      {
        heading: 'สิ่งที่ระบบไม่เรียกเก็บให้เอง',
        blocks: [
          list([
            '"งานที่ไม่มีออเดอร์": เลือกออเดอร์ให้แต่ละรายการ แล้วรายการจะย้ายขึ้นไปอยู่ในบรรทัดด้านบน',
            '"เรียกเก็บเอง": ราคาเหมาที่ยังเหลือเรียกเก็บ และงานที่ไม่ตรงกับวิธีคิดราคาของเครื่องจักรนั้น เช่น เที่ยวของเครื่องจักรที่คิดรายชั่วโมง เปิดรายการเรียกเก็บแล้วใส่ยอดเอง ถ้ารถบรรทุกคิดรายเที่ยวเสมอ ให้เพิ่มราคาของรถคันนั้นในออเดอร์',
            'รายการที่มีเครื่องหมาย "ต้องตรวจสอบ" จะไม่ถูกเสนอ ต้องแก้ให้เรียบร้อยก่อน',
          ]),
        ],
      },
      {
        heading: 'จำนวนคำนวณอย่างไร',
        blocks: [
          example([
            'รายชั่วโมง: ไปทำงานสองรอบ รอบละ 40 นาทีในวันเดียว ปัดเป็น 30 นาที 80 นาทีกลายเป็น 1.5 ชั่วโมง',
            'รายสัปดาห์: ทำงานสองวัน ราคา 12,000 ต่อสัปดาห์ เท่ากับสองในหกของสัปดาห์ 4,000',
            'รายวัน: ทำงานวันจันทร์ วันอังคาร และวันพฤหัสบดี สามวัน',
          ]),
          text('รายการงานเก็บจำนวนนาทีจริงไว้ การปัดเศษใช้เฉพาะในรายการเรียกเก็บ'),
        ],
      },
      {
        heading: 'เรียกเก็บทีละรายการ',
        blocks: [
          text('ในหน้าของออเดอร์แตะ "เรียกเก็บ" เลือกเครื่องจักรและวันที่ ติ๊กรายการงาน ตรวจยอดเงินแล้วบันทึก'),
          list([
            'ใช้กับราคาเหมา ค่าขนส่ง ค่าทิ้ง และค่าใช้จ่ายเพิ่มอื่น ๆ: เลือก "ราคาเหมา" พิมพ์ยอดเงิน แล้วอธิบายในหมายเหตุ',
            '"วันที่" ท้ายแบบฟอร์มคือวันที่ลูกค้าเริ่มค้างยอดนี้',
            'ราคาเหมาสำหรับเครื่องจักรสองคัน ให้ทำสองรายการ คันละหนึ่งรายการ หน้าของออเดอร์แสดงว่าเรียกเก็บไปแล้วเท่าไรจากยอดที่ตกลงไว้',
          ]),
        ],
      },
      {
        heading: 'ดูและแก้ไข',
        blocks: [
          text('"รายการเรียกเก็บ" ใน "เพิ่มเติม" แสดงรายการเรียกเก็บทั้งหมดของสัปดาห์หรือเดือน พร้อมตัวกรอง "ต้องตรวจสอบ" เครื่องจักร และลูกค้า'),
          text('เปิดรายการเรียกเก็บเพื่อแก้ไขหรือลบ หลังลบแล้ว รายการงานจะกลับเป็นยังไม่ได้เรียกเก็บ และยอดค้างของลูกค้าจะถูกคำนวณใหม่'),
          links(['orders', 'debts']),
        ],
      },
    ],
  },
  ru: {
    title: 'Начисление клиенту',
    summary: 'Начисление - это сумма, которую клиент должен заплатить за работу. Работа становится долгом клиента только после начисления.',
    sections: [
      {
        heading: 'Начислить за неделю',
        blocks: [
          steps([
            'Откройте "Еще", потом "Начислить за неделю", и выберите неделю.',
            'Под заголовком "Готово к начислению" стоит по одному блоку на каждый заказ и машину с работой за эту неделю. Tonlog уже посчитал количество и сумму по записям о работе; если у машины в заказе своя ставка, расчет идет по ней.',
            'Проверьте строки. Если с клиентом договорились иначе, измените количество, ставку или сумму и напишите причину в "Почему отличается от расчета".',
            'Нажмите "Начислить выбранное" внизу; над кнопкой виден итог выбранного. Начисления создаются, и долги клиентов вырастают на эти суммы.',
          ]),
          note('Повторное начисление за ту же неделю ничего не предложит: каждая запись о работе может быть только в одном начислении.'),
        ],
      },
      {
        heading: 'Что не начисляется само',
        blocks: [
          list([
            '"Работа без заказа": выберите заказ для каждой записи, и она перейдет в строки выше.',
            '"Начисляется вручную": фиксированные цены, по которым еще есть что начислить, и работа, которая не подходит под способ оплаты своей машины, например рейсы машины с оплатой по часам. Откройте начисление и укажите сумму сами. Если грузовик всегда оплачивается по рейсам, добавьте ему свою ставку в заказе.',
            'Записи с отметкой "Уточнить" не предлагаются. Сначала уточните их.',
          ]),
        ],
      },
      {
        heading: 'Как считается количество',
        blocks: [
          example([
            'По часам: два выезда по 40 минут в один день, округление до 30 минут. 80 минут превращаются в 1,5 часа.',
            'По неделям: два дня работы при ставке 12 000 за неделю. Две шестых недели, 4 000.',
            'По дням: работа в понедельник, вторник и четверг. Три дня.',
          ]),
          text('Записи о работе хранят настоящие минуты. Округление применяется только в начислении.'),
        ],
      },
      {
        heading: 'Одно начисление вручную',
        blocks: [
          text('В карточке заказа нажмите "Начислить". Выберите машину и даты, отметьте записи о работе, проверьте сумму и сохраните.'),
          list([
            'Так начисляют фиксированную цену, доставку, плату за свалку и другие дополнительные работы: выберите "Фиксированная цена", введите сумму и опишите ее в заметке.',
            '"Дата" в конце формы - это день, с которого клиент должен эту сумму.',
            'Для фиксированной цены на две машины сделайте два начисления, по одному на каждую машину. Карточка заказа показывает, сколько из согласованной суммы уже начислено.',
          ]),
        ],
      },
      {
        heading: 'Просмотреть и исправить',
        blocks: [
          text('"Начисления" в разделе "Еще" показывает все начисления за неделю или месяц, с фильтрами "Уточнить", по машине и по клиенту.'),
          text('Откройте начисление, чтобы изменить или удалить его. После удаления его записи о работе снова становятся неначисленными, а долг клиента пересчитывается.'),
          links(['orders', 'debts']),
        ],
      },
    ],
  },
}
