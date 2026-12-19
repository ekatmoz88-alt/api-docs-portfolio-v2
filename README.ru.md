[English](README.md) | **Русский**

# Портфолио API-документации V2

**Опубликованный портал документации:** https://ekatmoz88-alt.github.io/api-docs-portfolio-v2/

Портфолио по инженерии документации: API-контракты, доказательная проверка качества и методика проверки материалов, созданных с помощью ИИ.

## Что демонстрирует проект

- Документирование REST API на основе OpenAPI 3.1 (YAML).
- Структуру API Reference, примеры запросов и ответов, схемы и ошибки.
- Документирование SOAP-интеграций и анализ WSDL-подхода.
- Проектирование структуры, навигации и оформления документационного портала.
- Настройку автоматических проверок API-контрактов, примеров и доступности endpoint через GitHub Actions.
- Методологию проверки AI-generated материалов: источники фактов, статусы доказательств, детерминированные проверки и ручной контроль.

## Избранные материалы

| Материал | Что демонстрирует |
|---|---|
| [Спецификация Orders API](openapi/openapi.yaml) | OpenAPI 3.1, REST-эндпоинты, схемы и примеры |
| [Quickstart для Orders API](quickstart.md) | Аутентификация и примеры запросов к развёрнутому API |
| [Спецификация Navigation API](openapi/navigation-api.yaml) | Второй API-контракт, включённый в автоматические проверки |
| [Анализ Legacy SOAP API](legacy-soap-api-review.html) · [English detailed review](legacy-soap-api-review.en.html) | Анализ устаревших SOAP-интеграций и вариантов миграции |
| [Кейс SOAP-клиента UMMS](umms-enterprise-soap-client.html) | Структурированное описание SOAP-клиента и интеграционных концепций |
| [Исходник главной страницы портфолио](index.md) | Информационная архитектура, визуальная структура и навигация |
| [Архитектура CI/CD и подтверждение выполнения](docs/CI-CD.ru.md) | Независимые проверки контрактов, примеров и runtime-доступности |
| [Методика AI-assisted quality engineering](docs/AI-QUALITY-ENGINEERING.md) | Проверка фактов, статусы доказательств, детерминированные проверки и контроль публикации |

## Инструменты и процессы

- **API-контракты:** OpenAPI 3.1, YAML
- **Проверка контрактов и примеров:** Redocly CLI, Spectral, AJV 2020-12
- **Docs-as-Code:** Markdown, Git
- **Сайт:** Jekyll, HTML, CSS, GitHub Pages
- **Автоматизация:** GitHub Actions, Node.js, npm

Pipeline GitHub Actions устанавливает зафиксированные зависимости, выполняет npm audit, проверяет все три OpenAPI-документа через Spectral и Redocly, валидирует inline-примеры средствами AJV 2020-12, запускает регрессионные тесты валидатора, выполняет read-only GET smoke-тест Orders API без токена и собирает сайт Jekyll. Последний подтверждённый pull request запуск — [Run #112](https://github.com/ekatmoz88-alt/api-docs-portfolio-v2/actions/runs/49194357238): все обязательные проверки и сборка сайта завершились успешно. Публикация Pages была корректно пропущена, поскольку это был pull request.

Workflow проверяет inline-примеры по JSON Schema и запускает регрессионные тесты самого валидатора. GET-only smoke-тест проверяет доступность endpoint и ожидаемый ответ 401 без авторизации. Он не подтверждает успешное получение заказов с токеном и не заменяет полноценные API integration-тесты. Границы доказательств описаны в [архитектуре CI/CD](docs/CI-CD.ru.md) и [методике AI-assisted quality engineering](docs/AI-QUALITY-ENGINEERING.md).

## Развёрнутый Orders API

- Base URL: `https://ajnslobbgvnsoyezboqa.supabase.co/functions/v1/orders-api`
- Аутентификация: токен Supabase Auth + публичный ключ проекта
- Операции: `GET /orders`, `POST /orders`, `GET /orders/{id}`
- Изоляция данных: PostgreSQL Row Level Security ограничивает доступ владельцем заказа

Инструкции по регистрации, входу и запросам — в [Quickstart](quickstart.md).

## Контекст проекта

Orders API — реальный развёрнутый сервис на Supabase Edge Function, PostgreSQL и Supabase Auth. В публичной среде используйте контролируемые тестовые данные; не отправляйте реальные клиентские, платёжные или конфиденциальные сведения. Документация SOAP основана на реальной работе с enterprise-интеграцией и обезличена для публикации.

## Автор

**Kate Motsar** — Technical Writer | API Documentation | Documentation Engineering

[GitHub profile](https://github.com/ekatmoz88-alt) · [LinkedIn](https://www.linkedin.com/in/kate-motsar-b56974267/)

[English](README.md) | **Русский**


## Теги

`api-documentation` · `openapi-3-1` · `rest-api` · `soap` · `wsdl` · `docs-as-code` · `en-ru`


## Связанный пример портфолио

[Technical Writing Portfolio](https://github.com/ekatmoz88-alt/technical-writing-portfolio) — отдельный документационный кейс, построенный вокруг самостоятельного демонстрационного контракта Orders API. Он показывает проектирование API Reference, руководства разработчика, обработки ошибок, сценариев Webhooks, QA документации и Docs-as-Code.

Демонстрационный контракт из Technical Writing Portfolio не является контрактом развёрнутого Supabase Orders API в этом репозитории. Два репозитория демонстрируют разные сценарии API-документирования; их эндпоинты, схемы авторизации, возможности Webhooks и детали реализации нельзя считать взаимозаменяемыми.

## Дополнительные репозитории и стенды

- **[UMMS Local Stand и клиент .NET 8](https://github.com/ekatmoz88-alt/umms-local-stand)** ([веб-интерфейс](https://umms-local-stand.vercel.app)) — асинхронный SOAP 1.1 клиент на C# (.NET 8), хелпер шифрования `dat.umms` (AES-256), локальный Python mock-сервер и интерактивный макет сценариев №1–№4.
- **[Техническая документация ППО «Территория» и АРМ «Дешифратор»](https://github.com/ekatmoz88-alt/territory-descriptor-unified)** — сводная архитектура, As-Built реверс-инжиниринг, модели данных SQLite/Oracle и аудит МЧЗ/SOAP Faults.
