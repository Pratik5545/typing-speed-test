// --- DOM Elements ---
const quoteDisplayElement = document.getElementById('quoteDisplay');
const quoteInputElement = document.getElementById('quoteInput');
const timerElement = document.getElementById('timer');
const wpmElement = document.getElementById('wpm');
const accuracyElement = document.getElementById('accuracy');
const newGameBtn = document.getElementById('newGameBtn');
const container = document.getElementsByClassName('container')[0];

// --- API URL ---
const QUOTE_API_URL = 'https://api.quotable.io/random?minLength=200&maxLength=250';

// --- Fallback Quotes (agar API fail ho jaye) ---
const FALLBACK_QUOTES = [
    "The only way to do great work is to love what you do. If you haven't found it yet, keep looking. Don't settle. As with all matters of the heart, you'll know when you find it. And, like any great relationship, it just gets better and better as the years roll on.",
    "Innovation distinguishes between a leader and a follower. The people who are crazy enough to think they can change the world are the ones who do. Your time is limited, so don't waste it living someone else's life. Stay hungry, stay foolish.",
    "The future belongs to those who believe in the beauty of their dreams. Success is not final, failure is not fatal: it is the courage to continue that counts. The only impossible journey is the one you never begin. Believe you can and you're halfway there."
];

// --- Game Variables ---
let timer;
let timeLimit = 60;
let timeElapsed = 0;
let totalErrors = 0;
let totalCharsTyped = 0;
let gameStarted = false;
let quoteChars = []; // Array to store quote characters (spans)

// --- Event Listeners ---
newGameBtn.addEventListener('click', startNewGame);
quoteInputElement.addEventListener('input', handleTyping);

// --- 1. Start New Game ---
function startNewGame() {
    // Reset sab kuch
    clearInterval(timer); // Puraana timer roko
    
    // Reset Variables
    gameStarted = false;
    timeElapsed = 0;
    totalErrors = 0;
    totalCharsTyped = 0;

    // Reset UI
    quoteInputElement.disabled = false;
    quoteInputElement.value = '';
    quoteInputElement.focus();
    timerElement.innerText = timeLimit;
    wpmElement.innerText = '0';
    accuracyElement.innerText = '100%';
    
    // Naya quote API se fetch karo
    getNewQuote();
}

// --- 2. Fetch Quote from API with Timeout ---
async function getNewQuote() {
    // Loader dikhao
    container.classList.add('loading');
    
    try {
        // Timeout ke saath fetch (5 seconds)
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
        
        const response = await fetch(QUOTE_API_URL, {
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        const quote = data.content;

        displayQuote(quote);

    } catch (error) {
        console.error("Error fetching quote:", error.name, error.message);
        
        // Fallback quote use karo
        const randomIndex = Math.floor(Math.random() * FALLBACK_QUOTES.length);
        const fallbackQuote = FALLBACK_QUOTES[randomIndex];
        
        displayQuote(fallbackQuote);
        
        // User ko batao ki offline mode hai
        showNotification("Using offline quote. Check your internet connection.");
        
    } finally {
        // Loader hatao
        container.classList.remove('loading');
    }
}

// --- 3. Display Quote Function ---
function displayQuote(quote) {
    // Quote ko display karo
    quoteDisplayElement.innerHTML = ''; // Pehle saaf karo
    quoteChars = []; // Puraana array saaf karo

    quote.split('').forEach(char => {
        const charSpan = document.createElement('span');
        charSpan.innerText = char;
        quoteDisplayElement.appendChild(charSpan);
        quoteChars.push(charSpan);
    });

    // Pehle character ko 'active' mark karo
    if (quoteChars.length > 0) {
        quoteChars[0].classList.add('active');
    }
}

// --- 4. Show Notification ---
function showNotification(message) {
    // Simple notification dikhao (3 seconds ke liye)
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #ff6b6b;
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        z-index: 1000;
        font-size: 0.9rem;
        animation: slideIn 0.3s ease;
    `;
    notification.innerText = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// --- 5. Handle User Typing ---
function handleTyping() {
    if (!gameStarted) {
        startTimer();
        gameStarted = true;
    }

    const typedChars = quoteInputElement.value.split('');
    totalCharsTyped = typedChars.length;
    let currentErrors = 0;

    // Har character ko check karo
    quoteChars.forEach((charSpan, index) => {
        const typedChar = typedChars[index];

        // Reset classes
        charSpan.classList.remove('correct', 'incorrect', 'active');

        if (typedChar == null) {
            // Abhi tak type nahi kiya
            charSpan.classList.remove('correct', 'incorrect');
        } else if (typedChar === charSpan.innerText) {
            // Sahi type kiya
            charSpan.classList.add('correct');
        } else {
            // Galat type kiya
            charSpan.classList.add('incorrect');
            currentErrors++;
        }
    });

    totalErrors = currentErrors;

    // Naya 'active' character highlight karo
    if (totalCharsTyped < quoteChars.length) {
        quoteChars[totalCharsTyped].classList.add('active');
    }
    
    // --- Stats Calculate Karo (Live) ---
    
    // Accuracy
    let accuracy = 100;
    if (totalCharsTyped > 0) {
        accuracy = Math.floor(((totalCharsTyped - totalErrors) / totalCharsTyped) * 100);
    }
    accuracyElement.innerText = accuracy + '%';

    // Live WPM
    updateWPM();
}

// --- 6. WPM Calculation Function ---
function updateWPM() {
    if (timeElapsed > 0) {
        const minutes = timeElapsed / 60;
        const correctChars = totalCharsTyped - totalErrors;
        const wpm = Math.round((correctChars / 5) / minutes);
        wpmElement.innerText = wpm < 0 ? 0 : wpm;
    } else {
        wpmElement.innerText = '0';
    }
}

// --- 7. Timer Logic ---
function startTimer() {
    timeElapsed = 0;
    timerElement.innerText = timeLimit;

    timer = setInterval(() => {
        timeElapsed++;
        timerElement.innerText = timeLimit - timeElapsed;

        // Har second WPM update karo
        updateWPM();

        // Jab time khatam ho
        if (timeElapsed >= timeLimit) {
            endGame();
        }
    }, 1000);
}

// --- 8. End Game ---
function endGame() {
    clearInterval(timer);
    quoteInputElement.disabled = true;
    
    // Final WPM
    updateWPM();
}

// --- 9. Initialize on Page Load ---
window.addEventListener('DOMContentLoaded', () => {
    startNewGame();
});