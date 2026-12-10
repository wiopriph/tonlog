import type { GuideArticle } from '../types'
import { example, links, list, note, steps, text } from '../types'

export const expenses: GuideArticle = {
  slug: 'expenses',
  group: 'daily',
  icon: 'i-lucide-receipt',
  appLink: '/app/expenses',
  en: {
    title: 'Expenses',
    summary: 'Every purchase as one line: what was bought, for how much and for which machine.',
    sections: [
      {
        heading: 'Add an expense',
        blocks: [
          steps([
            'Open "Expenses" and add an expense. Enter the amount, what was bought and the date of the purchase.',
            'Choose the category: fuel, parts, repair services, maintenance, delivery and transport, dump and disposal, hired machines or other.',
            'For fuel enter the liters. Tonlog shows the price per liter, so a typing mistake is easy to see.',
            'Choose the machine. Without a machine the expense is shared by the whole company.',
            'Choose the shop or the workshop, or type a new name to add it. It is optional when the purchase is paid at once.',
          ]),
        ],
      },
      {
        heading: 'Paid or not',
        blocks: [
          text('"Paid at once" is on by default: the money has already left the company, and Tonlog records the payment itself.'),
          text('Turn it off when you bought on credit. The company then owes this amount to the shop, and the shop has to be chosen. Later open the expense and tap "Pay": in full or in parts.'),
          links(['money', 'debts']),
        ],
      },
      {
        heading: 'Start from the receipt',
        blocks: [
          text('"Photograph receipt" opens the camera of the phone and then the expense form with the photo already attached. You type only the amount and what was bought.'),
          text('Photos and PDF files can also be added later: up to 10 files for one expense. The photo is only a proof, Tonlog does not read the amount from it.'),
        ],
      },
      {
        heading: 'One receipt for two machines',
        blocks: [
          text('Enter two expenses, one for each machine.'),
          example([
            'Receipt for 5,000: hoses for PC 70 and oil for the truck.',
            'Expense 1: 3,000, parts, PC 70.',
            'Expense 2: 2,000, maintenance, the truck.',
          ]),
        ],
      },
      {
        heading: 'Find and check',
        blocks: [
          list([
            'The list shows a week or a month with the total and the liters of fuel bought.',
            'Filters in one row: "Not paid", "To clarify", then machine, category, repair and contact.',
            'An expense marked "To clarify" is saved but not counted in the totals until you fix it.',
          ]),
          note('Several purchases for one breakdown are collected into a repair, so you see what the repair cost in total.'),
          links(['repairs']),
        ],
      },
    ],
  },
  th: {
    title: 'ค่าใช้จ่าย',
    summary: 'การซื้อแต่ละครั้งคือหนึ่งบรรทัด: ซื้ออะไร เท่าไร ให้เครื่องจักรคันไหน',
    sections: [
      {
        heading: 'เพิ่มค่าใช้จ่าย',
        blocks: [
          steps([
            'เปิด "ค่าใช้จ่าย" แล้วเพิ่มรายการ ใส่ยอดเงิน ซื้ออะไร และวันที่ซื้อ',
            'เลือกหมวด: น้ำมัน อะไหล่ ค่าแรงซ่อม บำรุงรักษา ขนส่ง ค่าทิ้งขยะ เช่าเครื่องจักร หรืออื่นๆ',
            'ถ้าเป็นน้ำมันให้ใส่จำนวนลิตร Tonlog จะแสดงราคาต่อลิตร ทำให้เห็นง่ายถ้าพิมพ์ผิด',
            'เลือกเครื่องจักร ถ้าไม่เลือก ค่าใช้จ่ายจะเป็นค่าใช้จ่ายรวมของทั้งบริษัท',
            'เลือกร้านค้าหรืออู่ซ่อม หรือพิมพ์ชื่อใหม่เพื่อเพิ่ม ไม่บังคับถ้าจ่ายเงินทันที',
          ]),
        ],
      },
      {
        heading: 'จ่ายแล้วหรือยัง',
        blocks: [
          text('"จ่ายแล้วทันที" เปิดไว้ตั้งแต่แรก: เงินออกจากบริษัทไปแล้ว และ Tonlog บันทึกรายการจ่ายเงินให้เอง'),
          text('ปิดเมื่อซื้อเชื่อ บริษัทจะค้างยอดนี้กับร้านค้า และต้องเลือกร้านค้า ภายหลังเปิดค่าใช้จ่ายแล้วแตะ "จ่าย": จ่ายเต็มหรือจ่ายบางส่วนก็ได้'),
          links(['money', 'debts']),
        ],
      },
      {
        heading: 'เริ่มจากใบเสร็จ',
        blocks: [
          text('"ถ่ายรูปใบเสร็จ" จะเปิดกล้องของโทรศัพท์ แล้วเปิดฟอร์มค่าใช้จ่ายที่แนบรูปไว้ให้แล้ว คุณพิมพ์แค่ยอดเงินและสิ่งที่ซื้อ'),
          text('รูปและไฟล์ PDF เพิ่มทีหลังได้: สูงสุด 10 ไฟล์ต่อหนึ่งค่าใช้จ่าย รูปเป็นแค่หลักฐาน Tonlog ไม่อ่านยอดเงินจากรูป'),
        ],
      },
      {
        heading: 'ใบเสร็จใบเดียวสำหรับเครื่องจักรสองคัน',
        blocks: [
          text('ใส่เป็นสองรายการ รายการละหนึ่งคัน'),
          example([
            'ใบเสร็จ 5,000: สายไฮดรอลิกของ PC 70 และน้ำมันเครื่องของรถบรรทุก',
            'รายการที่ 1: 3,000 อะไหล่ PC 70',
            'รายการที่ 2: 2,000 บำรุงรักษา รถบรรทุก',
          ]),
        ],
      },
      {
        heading: 'ค้นหาและตรวจสอบ',
        blocks: [
          list([
            'รายการแสดงเป็นสัปดาห์หรือเดือน พร้อมยอดรวมและจำนวนลิตรน้ำมันที่ซื้อ',
            'ตัวกรองอยู่ในแถวเดียว: "ยังไม่จ่าย" "ต้องตรวจสอบ" ตามด้วยเครื่องจักร หมวด งานซ่อม และผู้ติดต่อ',
            'ค่าใช้จ่ายที่มีเครื่องหมาย "ต้องตรวจสอบ" ถูกบันทึกไว้ แต่ไม่นับในยอดรวมจนกว่าคุณจะแก้',
          ]),
          note('การซื้อหลายครั้งสำหรับการเสียครั้งเดียวรวมเป็นงานซ่อมได้ ทำให้เห็นว่างานซ่อมนั้นใช้เงินรวมเท่าไร'),
          links(['repairs']),
        ],
      },
    ],
  },
  ru: {
    title: 'Расходы',
    summary: 'Каждая покупка одной строкой: что купили, за сколько и для какой машины.',
    sections: [
      {
        heading: 'Добавить расход',
        blocks: [
          steps([
            'Откройте "Расходы" и добавьте расход. Укажите сумму, что купили и дату покупки.',
            'Выберите категорию: топливо, запчасти, услуги ремонта, обслуживание, доставка и перевозка, свалка и утилизация, аренда техники или другое.',
            'Для топлива укажите литры. Tonlog показывает цену за литр, поэтому опечатку легко заметить.',
            'Выберите машину. Без машины расход считается общим для всей компании.',
            'Выберите магазин или мастерскую или введите новое название, чтобы добавить. Это необязательно, когда покупка оплачена сразу.',
          ]),
        ],
      },
      {
        heading: 'Оплачено или нет',
        blocks: [
          text('"Оплачено сразу" включено по умолчанию: деньги уже ушли из компании, и Tonlog сам записывает платеж.'),
          text('Выключите, если купили в долг. Тогда компания должна эту сумму магазину, и магазин нужно выбрать. Позже откройте расход и нажмите "Оплатить": полностью или частями.'),
          links(['money', 'debts']),
        ],
      },
      {
        heading: 'Начать с чека',
        blocks: [
          text('"Сфотографировать чек" открывает камеру телефона, а потом форму расхода с уже прикрепленным фото. Вы вводите только сумму и что купили.'),
          text('Фото и PDF можно добавить и позже: до 10 файлов на один расход. Фото служит только подтверждением, сумму с него Tonlog не читает.'),
        ],
      },
      {
        heading: 'Один чек на две машины',
        blocks: [
          text('Внесите два расхода, по одному на каждую машину.'),
          example([
            'Чек на 5 000: шланги для PC 70 и масло для грузовика.',
            'Расход 1: 3 000, запчасти, PC 70.',
            'Расход 2: 2 000, обслуживание, грузовик.',
          ]),
        ],
      },
      {
        heading: 'Найти и проверить',
        blocks: [
          list([
            'Список показывает неделю или месяц с итогом и литрами купленного топлива.',
            'Фильтры в одну строку: "Не оплачено", "Уточнить", затем машина, категория, ремонт и контакт.',
            'Расход с отметкой "Уточнить" сохраняется, но не считается в итогах, пока вы его не исправите.',
          ]),
          note('Несколько покупок на одну поломку собираются в ремонт, и вы видите, во сколько ремонт обошелся в сумме.'),
          links(['repairs']),
        ],
      },
    ],
  },
}
