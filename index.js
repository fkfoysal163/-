const firebaseConfig = {
  apiKey: "AIzaSyA-A1nf2_VRKrxfpO5fQLvN9rXpIgjRN8Y",
  authDomain: "library-b99c4.firebaseapp.com",
  databaseURL: "https://library-b99c4-default-rtdb.firebaseio.com",
  projectId: "library-b99c4",
  storageBucket: "library-b99c4.firebasestorage.app",
  messagingSenderId: "57106241347",
  appId: "1:57106241347:web:9054679f9d3e6d8fea81f6",
  measurementId: "G-NWGP0M7NYW"
};
if (!firebase.apps.length) { firebase.initializeApp(firebaseConfig); }
const db = firebase.database();

document.getElementById('reportDate').value = new Date().toISOString().substring(0, 10);
let salesChart;

function initChart(salesData = [0,0], profitData = [0,0], labels = ['আজকের দিন', 'পুরো মাস']) {
    const ctx = document.getElementById('salesChart').getContext('2d');
    if(salesChart) salesChart.destroy();
    salesChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                { label: 'মোট বিক্রি (৳)', data: salesData, backgroundColor: '#3498db' },
                { label: 'মোট লাভ (৳)', data: profitData, backgroundColor: '#2ecc71' }
            ]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

function loadDashboardData() {
    let selectedDate = document.getElementById('reportDate').value;
    let selectedMonth = selectedDate.substring(0, 7);
    
    let daySale = 0, dayProfit = 0, dayDue = 0;
    let monthSale = 0, monthProfit = 0;

    db.ref('/').once('value').then(snapshot => {
        let data = snapshot.val() || {};
        let salesLog = data.salesLog ? Object.values(data.salesLog) : [];
        let orders = data.orders ? Object.values(data.orders) : [];
        let deliveredOrders = data.deliveredOrders ? Object.values(data.deliveredOrders) : [];

        // ১. রেগুলার স্পট সেলস হিসাব
        salesLog.forEach(sale => {
            if(sale.date === selectedDate) {
                daySale += sale.total;
                dayProfit += sale.profit;
            }
            if(sale.date.substring(0, 7) === selectedMonth) {
                monthSale += sale.total;
                monthProfit += sale.profit;
            }
        });

        // ২. অগ্রিম অর্ডারের পেন্ডিং বাকির হিসাব (তারিখ অনুযায়ী)
        orders.forEach(order => {
            if(order.date === selectedDate && order.status === 'Pending') {
                dayDue += (order.due || 0);
            }
        });

        // ৩. ডেলিভারি হয়ে যাওয়া অর্ডারের ক্যাশ কালেকশন ও লাভ
        deliveredOrders.forEach(order => {
            let orderDate = order.deliveryDate || order.date;
            if(orderDate === selectedDate) {
                daySale += (order.finalPaid || 0);
                dayProfit += (order.profit || 0);
            }
            if(orderDate.substring(0, 7) === selectedMonth) {
                monthSale += (order.finalPaid || 0);
                monthProfit += (order.profit || 0);
            }
        });

        document.getElementById('daySale').innerText = "৳ " + daySale;
        document.getElementById('dayProfit').innerText = "৳ " + dayProfit;
        document.getElementById('dayDue').innerText = "৳ " + dayDue;
        document.getElementById('monthSale').innerText = "৳ " + monthSale;
        document.getElementById('monthProfit').innerText = "৳ " + monthProfit;
        
        initChart([daySale, monthSale], [dayProfit, monthProfit], ['নির্বাচিত দিন', 'পুরো মাস']);
    }).catch(err => console.error("ডাটাবেস লোড এরর: ", err));
}

// ফায়ারবেস কানেক্ট হওয়ার পর ডাটা লোড হবে
setTimeout(loadDashboardData, 1200);