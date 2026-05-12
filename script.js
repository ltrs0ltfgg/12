// Ключ для хранения транзакций
const STORAGE_KEY = 'moneyflow_transactions';

// Загрузка транзакций из localStorage
function loadTransactions() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

// Сохранение транзакций
function saveTransactions(transactions) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

// Подсчёт баланса
function calculateBalance(transactions) {
    let balance = 0;
    transactions.forEach(t => {
        if (t.type === 'income') balance += t.amount;
        else balance -= t.amount;
    });
    return balance;
}

// Отображение списка транзакций на главной странице
function renderTransactionList() {
    const listContainer = document.getElementById('transaction-list');
    if (!listContainer) return;
    const transactions = loadTransactions();
    const sorted = [...transactions].sort((a,b) => new Date(b.date) - new Date(a.date));
    listContainer.innerHTML = '';
    sorted.slice(0, 10).forEach(t => {
        const li = document.createElement('li');
        li.className = 'transaction-item';
        li.innerHTML = `
            <span>${t.date} - ${t.category}</span>
            <span class="${t.type === 'income' ? 'income' : 'expense'}">
                ${t.type === 'income' ? '+' : '-'} ${t.amount.toFixed(2)} ₽
            </span>
            <small>${t.comment || ''}</small>
        `;
        listContainer.appendChild(li);
    });
    const balanceEl = document.getElementById('balance');
    if (balanceEl) {
        const balance = calculateBalance(transactions);
        balanceEl.textContent = `${balance.toFixed(2)} ₽`;
    }
}

// Добавление новой транзакции
function addTransaction(event) {
    event.preventDefault();
    const type = document.getElementById('type').value;
    const amount = parseFloat(document.getElementById('amount').value);
    const category = document.getElementById('category').value.trim();
    const date = document.getElementById('date').value;
    const comment = document.getElementById('comment').value.trim();

    if (isNaN(amount) || amount <= 0) {
        showMessage('Введите корректную сумму (>0)', 'error');
        return;
    }
    if (!category) {
        showMessage('Введите категорию', 'error');
        return;
    }
    if (!date) {
        showMessage('Выберите дату', 'error');
        return;
    }

    const transactions = loadTransactions();
    const newTransaction = {
        id: Date.now(),
        type,
        amount,
        category,
        date,
        comment
    };
    transactions.push(newTransaction);
    saveTransactions(transactions);
    showMessage('Транзакция добавлена!', 'success');
    document.getElementById('transaction-form').reset();
    // опционально: перенаправление на главную через 1 сек
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1000);
}

function showMessage(msg, type) {
    const msgDiv = document.getElementById('message');
    if (msgDiv) {
        msgDiv.innerHTML = `<div class="${type}">${msg}</div>`;
        setTimeout(() => msgDiv.innerHTML = '', 3000);
    } else {
        alert(msg);
    }
}

// Очистка данных (кнопка на главной)
function setupClearButton() {
    const clearBtn = document.getElementById('clear-data');
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            if (confirm('Удалить все транзакции?')) {
                localStorage.removeItem(STORAGE_KEY);
                renderTransactionList();
            }
        });
    }
}

// Для страницы аналитики: построение графиков
function renderCharts() {
    const transactions = loadTransactions();
    // расчёт расходов по категориям
    const expensesByCategory = {};
    let dates = [];
    let incomeByDate = {};
    let expenseByDate = {};

    transactions.forEach(t => {
        if (t.type === 'expense') {
            expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
        }
        // для тренда
        const d = t.date;
        if (!dates.includes(d)) dates.push(d);
        if (t.type === 'income') {
            incomeByDate[d] = (incomeByDate[d] || 0) + t.amount;
        } else {
            expenseByDate[d] = (expenseByDate[d] || 0) + t.amount;
        }
    });
    dates.sort();

    // круговая диаграмма
    const ctxExpense = document.getElementById('expenseChart')?.getContext('2d');
    if (ctxExpense && Object.keys(expensesByCategory).length > 0) {
        new Chart(ctxExpense, {
            type: 'pie',
            data: {
                labels: Object.keys(expensesByCategory),
                datasets: [{
                    data: Object.values(expensesByCategory),
                    backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF']
                }]
            }
        });
    }

    // линейный график
    const ctxTrend = document.getElementById('trendChart')?.getContext('2d');
    if (ctxTrend) {
        new Chart(ctxTrend, {
            type: 'line',
            data: {
                labels: dates,
                datasets: [
                    { label: 'Доходы', data: dates.map(d => incomeByDate[d] || 0), borderColor: '#2ecc71', fill: false },
                    { label: 'Расходы', data: dates.map(d => expenseByDate[d] || 0), borderColor: '#e74c3c', fill: false }
                ]
            }
        });
    }
}

// Инициализация в зависимости от страницы
document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname;
    if (path.includes('index.html') || path === '/' || path === '') {
        renderTransactionList();
        setupClearButton();
    } else if (path.includes('add-transaction.html')) {
        const form = document.getElementById('transaction-form');
        if (form) form.addEventListener('submit', addTransaction);
    } else if (path.includes('analytics.html')) {
        renderCharts();
    }
});