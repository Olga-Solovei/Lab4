const LIST_KEY = "readingList"
const FILTER_KEY = "readingFilter"
const DRAFT_KEY = "readingDraft"

const STATUS_NAMES = {
    toread: "К прочтению",
    read: "Прочитано"
}

const EMPTY_TEXTS = {
    all: "Список пуст. Добавьте первую запись",
    toread: "Нет записей со статусом «К прочтению»",
    read: "Нет записей со статусом «Прочитано»"
}

const form = document.getElementById("add-form")
const titleInput = document.getElementById("title")
const filtersBox = document.getElementById("filters")
const list = document.getElementById("list")
const emptyMessage = document.getElementById("empty")
const messageBox = document.getElementById("message")

let records = []
let currentFilter = "all"
let nextId = 1

function showMessage(text, type) {
    messageBox.textContent = text
    messageBox.classList.remove("warning")
    if (type) {
        messageBox.classList.add(type)
    }
}

function showError(inputId, message) {
    document.getElementById(`${inputId}Error`).textContent = message
    document.getElementById(inputId).classList.toggle("invalid", message !== "")
}

const validateTitle = (value) => {
    if (value.trim() === "") return "Введите название"
    return ""
}

const isValidRecord = (record) => {
    return record !== null &&
        typeof record === "object" &&
        Number.isInteger(record.id) &&
        typeof record.title === "string" &&
        record.title.trim() !== "" &&
        (record.status === "toread" || record.status === "read")
}

function loadList() {
    try {
        const raw = localStorage.getItem(LIST_KEY)
        if (raw === null) {
            return []
        }

        const data = JSON.parse(raw)
        if (!Array.isArray(data)) {
            throw new Error("Сохранённые данные не являются массивом")
        }

        const ids = []
        for (let i = 0; i < data.length; i++) {
            if (!isValidRecord(data[i]) || ids.includes(data[i].id)) {
                throw new Error("У записи некорректные поля или повторяется id")
            }
            ids.push(data[i].id)
        }
        return data
    } catch (error) {
        console.warn("Ошибка чтения списка:", error)
        showMessage("Сохранённый список повреждён или недоступен. Открыт пустой список.", "warning")
        return []
    }
}

function loadFilter() {
    try {
        const saved = localStorage.getItem(FILTER_KEY)
        if (saved === "all" || saved === "toread" || saved === "read") {
            return saved
        }
    } catch (error) {
        console.warn("Ошибка чтения фильтра:", error)
    }
    return "all"
}

function saveToLocalStorage(key, value) {
    try {
        localStorage.setItem(key, value)
    } catch (error) {
        console.warn("Ошибка записи в localStorage:", error)
        showMessage("Не удалось сохранить данные в localStorage. Приложение работает, но после обновления страницы изменения пропадут.", "warning")
    }
}

function saveList() {
    saveToLocalStorage(LIST_KEY, JSON.stringify(records))
}

function saveFilter() {
    saveToLocalStorage(FILTER_KEY, currentFilter)
}

function loadDraft() {
    try {
        return sessionStorage.getItem(DRAFT_KEY) || ""
    } catch (error) {
        console.warn("Ошибка чтения черновика:", error)
        return ""
    }
}

function saveDraft(value) {
    try {
        sessionStorage.setItem(DRAFT_KEY, value)
    } catch (error) {
        console.warn("Ошибка записи черновика:", error)
        showMessage("Не удалось сохранить черновик в sessionStorage.", "warning")
    }
}

function removeDraft() {
    try {
        sessionStorage.removeItem(DRAFT_KEY)
    } catch (error) {
        console.warn("Ошибка удаления черновика:", error)
    }
}

const getFilteredRecords = () => {
    if (currentFilter === "all") {
        return records
    }
    return records.filter((record) => record.status === currentFilter)
}

function createRecordItem(record) {
    const item = document.createElement("li")
    if (record.status === "read") {
        item.classList.add("read")
    }

    const info = document.createElement("div")
    const title = document.createElement("span")
    title.textContent = record.title
    title.classList.add("title")
    const badge = document.createElement("span")
    badge.textContent = STATUS_NAMES[record.status]
    badge.classList.add("badge", `badge-${record.status}`)
    info.append(title, badge)

    const actions = document.createElement("div")
    actions.classList.add("actions")

    const toggleButton = document.createElement("button")
    toggleButton.textContent = record.status === "read" ? "Вернуть" : "Прочитано"
    toggleButton.classList.add("secondary")
    toggleButton.setAttribute("data-action", "toggle")
    toggleButton.setAttribute("data-id", record.id)

    const deleteButton = document.createElement("button")
    deleteButton.textContent = "Удалить"
    deleteButton.classList.add("delete")
    deleteButton.setAttribute("data-action", "delete")
    deleteButton.setAttribute("data-id", record.id)

    actions.append(toggleButton, deleteButton)
    item.append(info, actions)
    return item
}

function render() {
    const visible = getFilteredRecords()
    list.textContent = ""

    for (let i = 0; i < visible.length; i++) {
        list.appendChild(createRecordItem(visible[i]))
    }

    emptyMessage.textContent = EMPTY_TEXTS[currentFilter]
    emptyMessage.classList.toggle("hidden", visible.length > 0)

    const buttons = filtersBox.querySelectorAll("button")
    for (let i = 0; i < buttons.length; i++) {
        const isActive = buttons[i].getAttribute("data-filter") === currentFilter
        buttons[i].classList.toggle("active", isActive)
    }
}

function addRecord(event) {
    event.preventDefault()

    const title = titleInput.value.trim()
    const error = validateTitle(title)
    showError("title", error)

    if (error) {
        return
    }

    records.push({ id: nextId, title: title, status: "toread" })
    nextId++
    saveList()

    titleInput.value = ""
    removeDraft()
    titleInput.focus()
    render()
}

function toggleStatus(id) {
    const record = records.find((item) => item.id === id)
    if (!record) {
        return
    }
    record.status = record.status === "read" ? "toread" : "read"
    saveList()
    render()
}

function deleteRecord(id) {
    records = records.filter((record) => record.id !== id)
    saveList()
    render()
}

function setFilter(filter) {
    currentFilter = filter
    saveFilter()
    render()
}

form.addEventListener("submit", addRecord)

titleInput.addEventListener("input", () => {
    showError("title", "")
    saveDraft(titleInput.value)
})

filtersBox.addEventListener("click", (event) => {
    const filter = event.target.getAttribute("data-filter")
    if (filter) {
        setFilter(filter)
    }
})

list.addEventListener("click", (event) => {
    const action = event.target.getAttribute("data-action")
    const id = Number(event.target.getAttribute("data-id"))

    if (action === "toggle") {
        toggleStatus(id)
    } else if (action === "delete") {
        deleteRecord(id)
    }
})

records = loadList()
currentFilter = loadFilter()
nextId = records.reduce((max, record) => Math.max(max, record.id), 0) + 1
titleInput.value = loadDraft()
render()
