import type { GuideArticle } from '../types'
import { links, list, note, steps, text } from '../types'

export const orders: GuideArticle = {
  slug: 'orders',
  group: 'clients',
  icon: 'i-lucide-clipboard-list',
  appLink: '/app/orders',
  en: {
    title: 'Orders',
    summary: 'An order is one job for a client: who pays, where the machines work and at what price.',
    sections: [
      {
        heading: 'Why orders come first',
        blocks: [
          text('A client is charged through an order. A work entry can be saved without an order, but it cannot be charged until an order is chosen. So add the order before the machine goes to the site, and choose it when you enter the work.'),
          text('A one-day call-out is also an order: the client and the price are enough.'),
        ],
      },
      {
        heading: 'Create an order',
        blocks: [
          steps([
            'Open "More", then "Orders", and add an order.',
            'Choose the client, or type a new name to add one.',
            'Enter the place. The name of the order can be left empty: it is then made from the client and the place.',
            'Choose how the client pays and enter the rate. The rate can be left empty until the price is agreed.',
            'In "What was agreed" write the terms in your own words: delivery, dumping, the minimum call-out, what happens if a machine breaks down.',
            'Save. The card of the order opens.',
          ]),
        ],
      },
      {
        heading: 'Five ways the client pays',
        blocks: [
          list([
            '"By the hour": the working minutes of a day are added up, rounded up once (to 30 minutes unless you change it), and multiplied by the rate.',
            '"By the day": every date with work counts as one day.',
            '"By the week": a week is six working days, so each date with work is one sixth of the weekly rate.',
            '"By the trip": the trips entered for the machine are multiplied by the rate.',
            '"Fixed price": the total is agreed in advance. You charge it by hand, in one piece or in parts.',
          ]),
        ],
      },
      {
        heading: 'When machines are paid differently',
        blocks: [
          text('One order can have an excavator paid by the hour and a truck paid by the trip. In the order form, under "Rates by machine", press "Add a machine", then choose the machine, how it is paid and its rate.'),
          list([
            'A machine from this list is charged by its own method and rate.',
            'A machine that is not listed is charged by the method and rate of the order.',
            'A new rate applies to work that is not charged yet. Charges already made keep their amounts.',
            'A one-off amount, such as a dumping fee, is not a rate: add it as a separate charge with "Fixed price".',
            'An order with a fixed price has no rates by machine.',
          ]),
          note('The method and the rate can still be changed in each charge.'),
        ],
      },
      {
        heading: 'The card of an order',
        blocks: [
          list([
            'At the top: how much the client still owes for this order, how much was charged and received.',
            '"Charge" makes a charge for this order, "Received" records the money the client paid.',
            '"Offer and files": the offer given to the client, the final receipt, photos of the site.',
            'Below: the terms of the order, the charges, the work entries, the money received and the files. "Edit" at the top opens the form of the order.',
          ]),
          links(['charges', 'money']),
        ],
      },
      {
        heading: 'Offer and files',
        blocks: [
          text('Attach photos or PDF files to the order: up to 10 files, 10 MB each. The name of the file is shown under it; tap the name to download the file under that name.'),
          text('A file is only a proof. The amount the client owes comes only from the charges.'),
        ],
      },
      {
        heading: 'Finish the order',
        blocks: [
          text('When the job is done, tap "Mark as completed" at the bottom of the card. A completed order is not offered in new work entries. Its history and the debt stay, and you can still charge it and receive money for it. It can be returned to active.'),
          note('An order with charges or payments cannot be deleted, only completed.'),
        ],
      },
    ],
  },
  th: {
    title: 'ออเดอร์',
    summary: 'ออเดอร์คืองานหนึ่งงานของลูกค้า: ใครจ่าย เครื่องจักรทำงานที่ไหน และราคาเท่าไร',
    sections: [
      {
        heading: 'ทำไมต้องมีออเดอร์ก่อน',
        blocks: [
          text('การเรียกเก็บเงินจากลูกค้าทำผ่านออเดอร์ รายการงานบันทึกโดยไม่มีออเดอร์ได้ แต่จะเรียกเก็บไม่ได้จนกว่าจะเลือกออเดอร์ ดังนั้นให้เพิ่มออเดอร์ก่อนที่เครื่องจักรจะไปหน้างาน แล้วเลือกออเดอร์ตอนบันทึกงาน'),
          text('งานวันเดียวก็เป็นออเดอร์เหมือนกัน: มีแค่ลูกค้ากับราคาก็พอ'),
        ],
      },
      {
        heading: 'สร้างออเดอร์',
        blocks: [
          steps([
            'เปิด "เพิ่มเติม" แล้วเปิด "ออเดอร์" และเพิ่มออเดอร์',
            'เลือกลูกค้า หรือพิมพ์ชื่อใหม่เพื่อเพิ่ม',
            'ใส่หน้างาน ชื่อออเดอร์เว้นว่างได้: ระบบจะตั้งจากชื่อลูกค้าและหน้างาน',
            'เลือกว่าลูกค้าจ่ายแบบไหน แล้วใส่ราคา ราคาเว้นว่างไว้ก่อนได้จนกว่าจะตกลงกัน',
            'ในช่อง "ตกลงอะไรกันไว้" เขียนเงื่อนไขด้วยคำของคุณเอง: ค่าขนส่ง ค่าทิ้ง ขั้นต่ำของการออกงาน ถ้าเครื่องจักรเสียจะทำอย่างไร',
            'บันทึก หน้าของออเดอร์จะเปิดขึ้น',
          ]),
        ],
      },
      {
        heading: 'ลูกค้าจ่ายได้ห้าแบบ',
        blocks: [
          list([
            '"รายชั่วโมง": นาทีทำงานของวันถูกรวมกัน ปัดขึ้นหนึ่งครั้ง (เป็น 30 นาที ถ้าคุณไม่เปลี่ยน) แล้วคูณด้วยราคา',
            '"รายวัน": ทุกวันที่มีงานนับเป็นหนึ่งวัน',
            '"รายสัปดาห์": หนึ่งสัปดาห์คือหกวันทำงาน แต่ละวันที่มีงานจึงเท่ากับหนึ่งในหกของราคาต่อสัปดาห์',
            '"รายเที่ยว": จำนวนเที่ยวที่บันทึกของเครื่องจักรคูณด้วยราคา',
            '"ราคาเหมา": ตกลงยอดรวมไว้ล่วงหน้า คุณเรียกเก็บเอง ครั้งเดียวหรือแบ่งเป็นงวด',
          ]),
        ],
      },
      {
        heading: 'เมื่อเครื่องจักรคิดราคาไม่เหมือนกัน',
        blocks: [
          text('ออเดอร์เดียวมีรถขุดที่คิดรายชั่วโมงและรถบรรทุกที่คิดรายเที่ยวได้ ในฟอร์มออเดอร์ ใต้ "ราคาแยกตามเครื่องจักร" กด "เพิ่มเครื่องจักร" แล้วเลือกเครื่องจักร วิธีคิดราคา และราคา'),
          list([
            'เครื่องจักรที่อยู่ในรายการนี้จะเรียกเก็บตามวิธีคิดและราคาของตัวเอง',
            'เครื่องจักรที่ไม่อยู่ในรายการจะเรียกเก็บตามวิธีคิดและราคาของออเดอร์',
            'ราคาใหม่ใช้กับงานที่ยังไม่ได้เรียกเก็บ รายการเรียกเก็บที่ทำไปแล้วยอดไม่เปลี่ยน',
            'ยอดครั้งเดียว เช่น ค่าทิ้งดิน ไม่ใช่ราคาต่อหน่วย ให้เพิ่มเป็นรายการเรียกเก็บแยกแบบ "ราคาเหมา"',
            'ออเดอร์แบบราคาเหมาไม่มีราคาแยกตามเครื่องจักร',
          ]),
          note('วิธีคิดและราคายังเปลี่ยนได้ในแต่ละรายการเรียกเก็บ'),
        ],
      },
      {
        heading: 'หน้าของออเดอร์',
        blocks: [
          list([
            'ด้านบน: ลูกค้ายังค้างสำหรับออเดอร์นี้เท่าไร เรียกเก็บไปเท่าไร และรับมาแล้วเท่าไร',
            '"เรียกเก็บ" สร้างรายการเรียกเก็บของออเดอร์นี้ "รับเงิน" บันทึกเงินที่ลูกค้าจ่ายมา',
            '"ใบเสนอราคาและไฟล์": ใบเสนอราคาที่ให้ลูกค้า ใบเสร็จตอนจบงาน รูปหน้างาน',
            'ด้านล่าง: เงื่อนไขของออเดอร์ รายการเรียกเก็บ รายการงาน เงินที่รับแล้ว และไฟล์ ปุ่ม "แก้ไข" ด้านบนเปิดแบบฟอร์มของออเดอร์',
          ]),
          links(['charges', 'money']),
        ],
      },
      {
        heading: 'ใบเสนอราคาและไฟล์',
        blocks: [
          text('แนบรูปหรือไฟล์ PDF กับออเดอร์ได้: สูงสุด 10 ไฟล์ ไฟล์ละไม่เกิน 10 MB ชื่อไฟล์แสดงอยู่ใต้ไฟล์ แตะที่ชื่อเพื่อดาวน์โหลดไฟล์ด้วยชื่อนั้น'),
          text('ไฟล์เป็นแค่หลักฐาน ยอดที่ลูกค้าค้างมาจากรายการเรียกเก็บเท่านั้น'),
        ],
      },
      {
        heading: 'ปิดออเดอร์',
        blocks: [
          text('เมื่องานจบ แตะ "เปลี่ยนเป็นเสร็จแล้ว" ที่ด้านล่างของหน้าออเดอร์ ออเดอร์ที่เสร็จแล้วจะไม่แสดงให้เลือกในรายการงานใหม่ ประวัติและยอดค้างยังอยู่ และยังเรียกเก็บกับรับเงินของออเดอร์นี้ได้ เปลี่ยนกลับเป็นกำลังทำได้'),
          note('ออเดอร์ที่มีรายการเรียกเก็บหรือรายการเงินลบไม่ได้ ทำได้แค่เปลี่ยนเป็นเสร็จแล้ว'),
        ],
      },
    ],
  },
  ru: {
    title: 'Заказы',
    summary: 'Заказ - это одна работа для клиента: кто платит, где работает техника и по какой цене.',
    sections: [
      {
        heading: 'Почему заказы идут первыми',
        blocks: [
          text('Клиенту начисляют через заказ. Запись о работе можно сохранить без заказа, но начислить ее нельзя, пока заказ не выбран. Поэтому добавьте заказ до того, как машина уедет на объект, и выбирайте его, когда вносите работу.'),
          text('Выезд на один день тоже заказ: достаточно клиента и цены.'),
        ],
      },
      {
        heading: 'Создать заказ',
        blocks: [
          steps([
            'Откройте "Еще", потом "Заказы", и добавьте заказ.',
            'Выберите клиента или введите новое название, чтобы добавить его.',
            'Укажите место. Название заказа можно оставить пустым: тогда оно составится из клиента и места.',
            'Выберите, как платит клиент, и введите ставку. Ставку можно оставить пустой, пока цена не согласована.',
            'В "О чем договорились" запишите условия своими словами: доставка, свалка, минимальный выезд, что делать, если машина сломается.',
            'Сохраните. Откроется карточка заказа.',
          ]),
        ],
      },
      {
        heading: 'Пять способов оплаты',
        blocks: [
          list([
            '"По часам": рабочие минуты за день складываются, один раз округляются вверх (до 30 минут, если вы не поменяли) и умножаются на ставку.',
            '"По дням": каждая дата с работой считается как один день.',
            '"По неделям": неделя - это шесть рабочих дней, поэтому каждая дата с работой равна одной шестой недельной ставки.',
            '"По рейсам": рейсы, записанные для машины, умножаются на ставку.',
            '"Фиксированная цена": сумма согласована заранее. Вы начисляете ее вручную, целиком или частями.',
          ]),
        ],
      },
      {
        heading: 'Когда машины оплачиваются по-разному',
        blocks: [
          text('В одном заказе экскаватор может оплачиваться по часам, а грузовик по рейсам. В форме заказа под заголовком "Ставки по машинам" нажмите "Добавить машину", выберите машину, способ оплаты и ставку.'),
          list([
            'Машина из этого списка начисляется по своему способу и своей ставке.',
            'Машина, которой нет в списке, начисляется по способу и ставке заказа.',
            'Новая ставка действует на работу, которая еще не начислена. Уже сделанные начисления свои суммы сохраняют.',
            'Разовая сумма, например плата за свалку, - это не ставка: добавьте ее отдельным начислением со способом "Фиксированная цена".',
            'У заказа с фиксированной ценой ставок по машинам нет.',
          ]),
          note('Способ и ставку по-прежнему можно изменить в каждом начислении.'),
        ],
      },
      {
        heading: 'Карточка заказа',
        blocks: [
          list([
            'Вверху: сколько клиент еще должен по этому заказу, сколько начислено и получено.',
            '"Начислить" создает начисление по этому заказу, "Получено" записывает деньги, которые заплатил клиент.',
            '"Оффер и файлы": оффер, который дали клиенту, итоговый чек, фото объекта.',
            'Ниже: условия заказа, начисления, записи о работе, полученные деньги и файлы. "Изменить" в верхней строке открывает форму заказа.',
          ]),
          links(['charges', 'money']),
        ],
      },
      {
        heading: 'Оффер и файлы',
        blocks: [
          text('Прикрепите к заказу фото или PDF: до 10 файлов, каждый до 10 МБ. Под файлом показано его название; нажмите на название, чтобы скачать файл под этим именем.'),
          text('Файл служит только подтверждением. Сумма, которую должен клиент, берется только из начислений.'),
        ],
      },
      {
        heading: 'Завершить заказ',
        blocks: [
          text('Когда работа сделана, нажмите "Отметить завершенным" внизу карточки. Завершенный заказ не предлагается в новых записях о работе. Его история и долг остаются, по нему по-прежнему можно начислять и получать деньги. Его можно вернуть в активные.'),
          note('Заказ с начислениями или платежами нельзя удалить, только завершить.'),
        ],
      },
    ],
  },
}
