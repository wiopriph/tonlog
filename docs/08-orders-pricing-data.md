# Таблицы клиентов, заказов и начислений — этап 2Б

Версия 0.3 от 2026-10-30. Проект схемы PostgreSQL, не реальные миграции. Поведение — в [ТЗ 2Б](stages/02b-orders-and-pricing.md). Сущности этапа 2А — в [07-equipment-work-data.md](07-equipment-work-data.md). Аналитика фикса — в [09-fixed-revenue-allocation.md](09-fixed-revenue-allocation.md).

## 1. Связи

```mermaid
erDiagram
  CUSTOMERS ||--o{ ORDERS : orders
  SITES o|--o{ ORDERS : main_site
  ORDERS ||--o{ ORDER_LINES : includes
  ORDER_LINES ||--o{ ORDER_LINE_TERMS : price_history
  ORDER_LINES ||--o{ ORDER_LINE_EQUIPMENT : fulfilled_by
  EQUIPMENT ||--o{ ORDER_LINE_EQUIPMENT : assigned
  ORDER_LINES ||--o{ ORDER_BILLABLE_DAYS : agreed_dates
  ORDER_LINES o|--o{ WORK_ENTRIES : work
  ORDER_LINES ||--o{ CUSTOMER_CHARGES : charges
  CUSTOMER_CHARGES ||--o{ CHARGE_WORK_SOURCES : uses_work
  WORK_ENTRIES ||--o{ CHARGE_WORK_SOURCES : sources
  CUSTOMER_CHARGES ||--o{ CHARGE_DAY_SOURCES : uses_days
  ORDER_BILLABLE_DAYS ||--o{ CHARGE_DAY_SOURCES : sources
```

Связи источников допускают историю отмененных расчетов, но не два активных начисления на один источник. Физическая машина может заменяться в одной позиции заказа.

## 2. Общие поля и ограничения

Все таблицы принадлежат компании: `id uuid PK`, `company_id uuid NOT NULL FK companies(id)`. Для составных ссылок — `UNIQUE(company_id, id)`.

Изменяемые таблицы имеют `created_by`, `updated_by` (UUID FK profiles), `created_at`, `updated_at` (`timestamptz`, UTC), `version integer NOT NULL DEFAULT 1`. Все эти значения назначает сервер. Источники начисления — специальный случай, описан отдельно ниже.

Создание самостоятельных записей клиентом использует `creation_request_id uuid NOT NULL`, `creation_payload_hash char(64) NOT NULL` и `UNIQUE(company_id, creation_request_id)`. Для составного создания заказа/позиций ключ относится ко всей операции. Внутренние дочерние записи создаются в той же транзакции, без независимых клиентских повторов.

Денежные поля — `bigint` в минимальных единицах валюты. В JSON API они передаются десятичными строками, чтобы не терять точность больших int64 в JavaScript. Промежуточные умножения/деления выполняются точно; сумма округляется до минимальной единицы валюты один раз. Предлагаемое денежное округление для неотрицательных сумм — половины вверх; это технический выбор, отдельно от округления минут.

Финансовые записи хранят снимок `currency_code`. Составной FK `(company_id, currency_code)` ссылается на дополнительный `UNIQUE(id, currency_code)` компании; каскадное изменение валюты не используется. Даже черновая запись со снимком валюты блокирует ее обычную смену, как и ставки/прочие денежные величины из общего контракта §1. Проверять только согласованные тарифы недостаточно.

Все внешние ссылки на бизнес-сущности проверяются составными FK с `company_id`. Значения клиента/заказа/позиции в одном начислении согласуются дополнительными составными ключами, а не только фильтром интерфейса.

## 3. `customers`

Общие поля + ключ создания:

| Поле | Тип | Смысл |
| --- | --- | --- |
| `code` | `varchar(32) NOT NULL` | Автоматический код, уникальный в компании |
| `display_name` | `varchar(160) NOT NULL` | Непустое название/имя |
| `contact_name` | `varchar(120) NULL` | Контактное лицо |
| `phone` | `varchar(80) NULL` | Телефон; ввод не требует подтверждения и не дает доступ в приложение |
| `email` | `varchar(254) NULL` | Контактный email, не Auth-пользователь |
| `notes` | `text NULL` | Заметки |
| `archived_at` | `timestamptz NULL` | Архив |
| `archived_by` | `uuid NULL`, FK profiles | Автор архива |

`UNIQUE(company_id, code)`. Название не уникально. Архивные карточки остаются в истории. Удалять или сливать клиентов с долгами без отдельной операции нельзя.

## 4. `sites`

Общие поля + ключ создания:

| Поле | Тип | Смысл |
| --- | --- | --- |
| `name` | `varchar(160) NOT NULL` | Название объекта |
| `address` | `text NULL` | Свободный адрес/ориентир |
| `notes` | `text NULL` | Заметки |
| `archived_at` | `timestamptz NULL` | Архив |
| `archived_by` | `uuid NULL`, FK profiles | Автор архива |

Постоянного обязательного `customer_id` нет. Один объект может встречаться у разных заказов/клиентов. Совпадение названия не объединяет карточки автоматически.

## 5. `orders`

Общие поля + ключ создания:

| Поле | Тип | Смысл |
| --- | --- | --- |
| `code` | `varchar(32) NOT NULL` | Автоматический код заказа |
| `customer_id` | `uuid NOT NULL`, составной FK customers | Единственный клиент этой договоренности |
| `primary_site_id` | `uuid NULL`, составной FK sites | Основной объект, если известен |
| `title` | `varchar(200) NOT NULL` | Название; можно предложить из клиента/объекта |
| `description` | `text NULL` | Согласованный объем/маршрут и комментарий |
| `status` | `text NOT NULL DEFAULT 'draft'` | `draft`, `active`, `completed`, `cancelled` |
| `planned_start_on` | `date NULL` | Плановое начало |
| `planned_end_on` | `date NULL` | Плановое окончание, включительно |
| `completed_at` | `timestamptz NULL` | Когда отмечено завершение |
| `cancelled_at` | `timestamptz NULL` | Когда отменен |
| `cancellation_reason` | `text NULL` | Обязательна для отмены |

`UNIQUE(company_id, code)` и `UNIQUE(company_id, customer_id, id)` для проверки клиентского контекста начислений. При заданных обеих плановых датах конец не раньше начала. Плановые даты не определяют автоматически начисляемое количество дней.

Состояние оплаты здесь не хранится вручную. `completed` не означает `paid`. Клиент заказа не меняется простым PATCH после проведенных начислений; перенос долга требует отдельного сценария.

## 6. `order_lines`

Общие поля:

| Поле | Тип | Смысл |
| --- | --- | --- |
| `order_id` | `uuid NOT NULL`, составной FK orders | Заказ |
| `position` | `integer NOT NULL` | Порядок строки в заказе |
| `service_kind` | `text NOT NULL` | `equipment_work`, `delivery`, `other` |
| `description` | `varchar(500) NOT NULL` | Услуга/объем, например «Экскаватор на объект» |
| `requested_equipment_type` | `text NULL` | Тип требуемой техники; не конкретная машина |
| `notes` | `text NULL` | Комментарий к согласованному объему |
| `is_archived` | `boolean NOT NULL DEFAULT false` | Не выбирать для новых работ, история сохраняется |
| `allocation_input_revision` | `integer NOT NULL DEFAULT 0` | Служебная версия состава фактов/назначений для проверки актуальности распределения фикса |

`UNIQUE(company_id, order_id, position)` и `UNIQUE(company_id, order_id, id)`. Для hourly/daily/weekly/per_trip позиция представляет одну заказанную единицу услуги; замены не увеличивают ее количество, дополнительная одновременно заказанная единица — другая позиция. Исключение fixed: одна позиция может быть общим пакетом работ нескольких одновременно участвующих машин, с одной согласованной суммой и несколькими назначениями/фактами этой позиции. requested_equipment_type у смешанного пакета не ограничивает его одной моделью/типом; обычно NULL. Правило пакета — [общий контракт, §7](14-cross-module-contracts.md).

Цены находятся в версиях условий. Архив позиции не отменяет начислений и не удаляет назначения/факты.

При изменении относящихся к позиции фактов/назначений `allocation_input_revision` увеличивается в той же транзакции. Изменение обычного справочного тарифа само по себе этот счетчик не меняет.

## 7. `order_line_terms`

Общие поля:

| Поле | Тип | Смысл |
| --- | --- | --- |
| `order_line_id` | `uuid NOT NULL`, составной FK order_lines | Позиция |
| `effective_from` | `date NOT NULL` | Начало действия, включительно |
| `effective_until` | `date NULL` | Конец, исключительно; `NULL` — без заданного конца |
| `state` | `text NOT NULL DEFAULT 'draft'` | `draft` / `agreed` |
| `agreed_at` | `timestamptz NULL` | Когда оператор системы зафиксировал согласованные условия |
| `agreed_by` | `uuid NULL`, FK profiles | Кто зафиксировал договоренность; это не электронная подпись клиента |
| `pricing_method` | `text NOT NULL` | `hourly`, `daily`, `weekly`, `per_trip`, `fixed` |
| `unit_price_minor` | `bigint NULL` | Неотрицательная ставка единицы в валюте компании; `NULL` — неизвестно, 0 — явно бесплатно |
| `currency_code` | `char(3) NOT NULL` | Валюта компании |
| `rounding_mode` | `text NULL` | Для hourly: `none` / `ceil`; обычный вариант — `ceil` |
| `rounding_step_minutes` | `integer NULL` | Для ceil — положительный шаг; стандарт Superman 30 |
| `rounding_scope` | `text NULL` | Для hourly обычный `order_equipment_day` |
| `working_days_per_week` | `smallint NULL` | Для weekly, по умолчанию Superman — 6; допустимо 1–7 для других договоренностей |
| `partial_week_policy` | `text NULL` | Для weekly — `by_agreement` в первой версии |
| `agreement_note` | `text NULL` | Уточнение условий, исключений, причины изменения |

Для agreed обязательны известная ставка, полный набор применимых правил и поля фиксации договоренности. Для нечасовых методов поля округления минут `NULL`; для ненедельных методы недели `NULL`. Конец периода позже начала. `UNIQUE(company_id, order_line_id, id)` — цель FK снимка начисления.

Периоды agreed одной позиции не пересекаются. Конкурентная запись сериализуется по позиции и защищается ограничением интервалов/транзакционной проверкой. Draft-условия сами по себе не применяются к начислению.

Использованная цена не редактируется. Допускается закрыть прежнюю agreed-версию будущей датой и создать следующую, если проведенные источники прежней версии остаются в ее периоде. Изменение метода fixed на переменный после проведения нельзя использовать для повторной оплаты того же объема; дополнительный объем оформляется новой позицией.

## 8. `order_line_equipment`

Общие поля:

| Поле | Тип | Смысл |
| --- | --- | --- |
| `order_line_id` | `uuid NOT NULL`, составной FK order_lines | Какая позиция исполняется |
| `equipment_id` | `uuid NOT NULL`, составной FK equipment | Физическая машина |
| `starts_on` | `date NOT NULL` | Дата начала назначения |
| `ends_before` | `date NULL` | Конец, исключительно |
| `assignment_kind` | `text NOT NULL` | `initial` / `replacement` |
| `replaces_assignment_id` | `uuid NULL` | Предыдущее назначение этой же позиции и компании |
| `reason` | `text NULL` | Причина замены, обязательна при replacement |

Для self-FK используется `UNIQUE(company_id, order_line_id, id)`. Замена ссылается на существующее назначение той же позиции, не на себя; циклы запрещены. Дата назначения должна покрывать дату связанных фактов.

Для нефиксированной единицы даты назначений пересекаются только в день последовательной замены D: старое назначение покрывает D (например ends_before=D+1), новое starts_on=D. Длительная параллельная работа требует отдельных позиций. Для общего fixed-пакета несколько initial-назначений могут перекрываться без фиктивной замены. Совместимость проверяется при согласовании условий/проведении; неизвестная цена не запрещает сохранить фактическую работу. Фактические интервалы машин хранятся отдельно. Назначение не является счетом за аренду, не доказывает факт работы и не создает новый расчетный день.

## 9. `order_billable_days`

Общие поля:

| Поле | Тип | Смысл |
| --- | --- | --- |
| `order_line_id` | `uuid NOT NULL`, составной FK order_lines | Позиция предоставления, не физическая машина |
| `service_date` | `date NOT NULL` | Дата, решение об оплате которой принимается |
| `billing_state` | `text NOT NULL DEFAULT 'pending'` | `pending`, `billable`, `excluded` |
| `reason_code` | `text NULL` | `regular`, `breakdown`, `early_completion`, `customer_decision`, `other` |
| `agreement_note` | `text NULL` | Пояснение договоренности; обязательно при исключении/нестандартном решении |
| `reviewed_at` | `timestamptz NULL` | Когда принято решение |
| `reviewed_by` | `uuid NULL`, FK profiles | Кто внес решение |

`UNIQUE(company_id, order_line_id, service_date)`: при замене машины в тот же день не появляется второй день позиции. Для billable/excluded обязательны поля проверки; для excluded — причина и пояснение. Pending не считается ни оплачиваемым, ни исключенным по умолчанию.

В первой модели дата дает одну целую единицу предоставления либо исключается. Полдня автоматически из часов не выводится; согласованная стоимость неполного дня задается в расчете с причиной. Если требуется самостоятельная дробная единица дня для отчетов/цен, это отдельное уточнение модели.

Изменение дня, зарезервированного или использованного начислением, выполняется через освобождение/пересборку черновика либо корректировку проведенного расчета.

## 10. Дополнение `work_entries` этапа 2А

Добавляются необязательные поля:

| Поле | Тип | Проверка |
| --- | --- | --- |
| `order_id` | `uuid NULL` | Заказ компании |
| `order_line_id` | `uuid NULL` | Позиция того же заказа; обязательна для автоматического расчета факта |
| `site_id` | `uuid NULL` | Уточненный фактический объект компании |

Связь `(company_id, order_id, order_line_id)` ссылается на `(company_id, order_id, id)` позиции. `order_line_id` не задается без order_id. Назначение машины и применимые условия проверяются по дате. Клиент берется из заказа, а не дублируется произвольно в факте. Старые непривязанные записи и исходный контекст сохраняются.

## 11. `customer_charges`

Общие поля + ключ создания:

| Поле | Тип | Смысл |
| --- | --- | --- |
| `customer_id`, `order_id`, `order_line_id` | `uuid NOT NULL` | Связанные клиент, заказ, позиция одной компании |
| `terms_id` | `uuid NOT NULL` | Согласованная версия условий той же позиции |
| `terms_version_snapshot` | `integer NOT NULL` | Версия условий при сохранении расчета |
| `status` | `text NOT NULL DEFAULT 'draft'` | `draft`, `posted`, `voided` |
| `calculation_key` | `text NOT NULL` | Серверный ключ расчетной группы, не произвольное поле клиента |
| `period_from` | `date NOT NULL` | Начало выбранной даты/периода |
| `period_until` | `date NOT NULL` | Конец периода, исключительно |
| `effective_date` | `date NULL` | Дата управленческого начисления; обязательна при posted, не дата поступления денег |
| `equipment_id` | `uuid NULL`, составной FK equipment | Обязателен для обычных hourly/per_trip; для fixed — NULL, фактические машины связываются аналитикой |
| `currency_code` | `char(3) NOT NULL` | Снимок валюты |
| `pricing_method_snapshot` | `text NOT NULL` | Метод исходных условий |
| `contract_unit_price_minor` | `bigint NOT NULL` | Согласованная исходная ставка |
| `applied_unit_price_minor` | `bigint NOT NULL` | Ставка фактического выбранного способа расчета; отличается при согласованном переходе с недельной на дневную |
| `quantity_unit` | `text NOT NULL` | `hour`, `day`, `week`, `trip`, `fixed` |
| `quantity_numerator` | `bigint NOT NULL` | Числитель расчетного количества |
| `quantity_denominator` | `bigint NOT NULL` | Положительный знаменатель; минуты/60 либо дни/6 хранятся точно |
| `actual_minutes_snapshot` | `integer NULL` | Чистые фактические минуты группы hourly |
| `billable_minutes` | `integer NULL` | Минуты после согласованного округления |
| `rounding_mode_snapshot` | `text NULL` | Примененное правило минут |
| `rounding_step_snapshot` | `integer NULL` | Примененный шаг |
| `working_days_per_week_snapshot` | `smallint NULL` | Для недельного расчета, обычно 6 |
| `settlement_method` | `text NOT NULL` | `standard`, `full_week`, `proportional_days`, `agreed_daily_rate`, `manual_amount` |
| `calculated_amount_minor` | `bigint NULL` | Сумма по расчетной формуле, назначается сервером |
| `agreed_amount_override_minor` | `bigint NULL` | Явно согласованный итог вместо формулы |
| `amount_minor` | `bigint NULL`, вычисляемое | `COALESCE(agreed_amount_override_minor, calculated_amount_minor)`; posted требует известную сумму |
| `agreement_reason` | `text NULL` | Обязательно при нестандартном решении, override или неполной неделе |
| `review_reason` | `text NULL` | Дополнительная проверка, например `short_visit`; требует явного пояснения согласованной цены |
| `posted_at`, `posted_by` | `timestamptz NULL`, `uuid NULL` FK profiles | Проведение |
| `voided_at`, `voided_by` | `timestamptz NULL`, `uuid NULL` FK profiles | Отмена |
| `void_reason` | `text NULL` | Причина отмены |

Суммы неотрицательны; отрицательные кредитовые корректировки/возвраты требуют отдельной модели. Для posted effective_date не в будущем по [общему контракту](14-cross-module-contracts.md); будущая запись остается draft. Неизвестный итог у черновика — `NULL`, не 0. Для fixed число единиц обычно 1; стоимость всего объема не умножается на число связанных машин.

Примеры точных количеств: 150 минут = `150/60` часа; пять дней пропорциональной недели = `5/6` недели; отдельная дневная ставка за пять дней = `5/1` дня. Финальное округление денежной суммы выполняется после умножения, не через приблизительную десятичную дробь 0,833333.

`calculation_key` для обычного hourly — компания/заказ/машина/дата, без дробления на интервалы. Для fixed — позиция и весь согласованный объем. Для дневного/недельного расчета — позиция и выбранный период; пересечение источников дополнительно исключается таблицами ниже. Частичный уникальный индекс `(company_id, calculation_key) WHERE status IN ('draft','posted')` блокирует две активные версии одного расчета.

Составные FK проверяют принадлежность заказа клиенту, позиции заказу и terms позиции. Период и источники должны иметь единую применимую agreed-версию цены. Поздний факт в уже проведенной hourly-группе требует пересборки/корректировки; его нельзя округлить и провести вторым независимым расчетом того же дня.

## 12. `charge_work_sources`

Снимок фактов для hourly/per_trip. Поля:

| Поле | Тип | Смысл |
| --- | --- | --- |
| `id`, `company_id` | `uuid` | PK и компания |
| `charge_id` | `uuid NOT NULL` | Составной FK customer_charges |
| `work_entry_id` | `uuid NOT NULL` | Составной FK work_entries |
| `source_version` | `integer NOT NULL` | Версия факта, использованная расчетом |
| `actual_minutes_snapshot` | `integer NULL` | Чистые минуты источника |
| `trip_count_snapshot` | `integer NULL` | Рейсы источника |
| `is_active` | `boolean NOT NULL DEFAULT true` | Источник зарезервирован draft/posted; false после отмены/освобождения |
| `created_at`, `created_by` | `timestamptz`, `uuid` FK profiles | Создание связи |

`UNIQUE(company_id, charge_id, work_entry_id)` и частичная уникальность `(company_id, work_entry_id) WHERE is_active`. Источник должен быть confirmed и соответствовать заказу/позиции/машине/виду тарифа. Исходные снимки не редактируются; служебное освобождение `is_active` — только в транзакции изменения/отмены начисления с audit. У этих внутренних связей нет отдельного пользовательского PATCH.

## 13. `charge_day_sources`

Аналогичная связь дневных/недельных решений:

| Поле | Тип | Смысл |
| --- | --- | --- |
| `id`, `company_id` | `uuid` | PK и компания |
| `charge_id` | `uuid NOT NULL` | Составной FK customer_charges |
| `billable_day_id` | `uuid NOT NULL` | Составной FK order_billable_days |
| `source_version` | `integer NOT NULL` | Версия решения |
| `billing_state_snapshot` | `text NOT NULL` | `billable` / `excluded`, не pending |
| `reason_snapshot` | `text NULL` | Причина принятого решения |
| `is_active` | `boolean NOT NULL DEFAULT true` | Дата покрыта активным расчетом |
| `created_at`, `created_by` | `timestamptz`, `uuid` FK profiles | Создание связи |

`UNIQUE(company_id, charge_id, billable_day_id)` и частичная уникальность `(company_id, billable_day_id) WHERE is_active`. В расчет можно включить исключенные даты как объяснение решения; они также считаются покрытыми этим расчетом и не начисляются второй раз без корректировки.

Даты позиции при замене не создаются повторно на каждую машину. Подтверждение цены периода само по себе не распределяет выручку по этим машинам. Аналитика фикса описана в 09; правило для другой периодической выручки пока отдельно не согласовано (A-009).

Граница текущей hourly-схемы: расчетная группа company/order/equipment/day содержит одну позицию и одну применимую terms. Если факты требуют нескольких позиций/ставок в этой же группе, один order_line_id/terms_id и override суммы их не представляют. До отдельного компонентного контракта Q-019 проведение отклоняется с UNSUPPORTED_BILLING_CASE; нельзя обходить ключ второй проводкой или скрыто перепривязать факты.

## 14. Транзакции и источники истины

Создание/изменение draft атомарно проверяет расчетную группу, версии и резервирует источники. Post заново проверяет права, состояние, комплектность, версии, цену и уникальность; preview — только подсказка.

Проведение сохраняет неизменяемый снимок. Void сохраняет причину, выводит сумму из текущего итога и освобождает источники/ключ; при появлении оплат требуется дополнительная защита этапа 4. Нельзя сохранять освобождение источников отдельно от отмены и оставлять активную сумму без источников.

Изменения создают audit с типами `customer`, `site`, `order`, `order_line`, `customer_charge`. Перечень действий: created/updated, изменение статуса заказа, назначение/замена машины, согласование условий/дня, создание/изменение draft, post и void. История не является дополнительным источником выручки.

Факты, дни, условия и суммы разных компаний нельзя объединять даже при совпадающих названиях. Все составные изменения реализуются серверными транзакционными функциями с проверкой роли/компании.

При отмене начисления его действующее распределение также исключается из текущей аналитики атомарно. Отчеты не складывают всю сумму начисления и его доли как две выручки.
