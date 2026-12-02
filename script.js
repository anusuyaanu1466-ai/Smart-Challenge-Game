const $ = id => document.getElementById(id);
let score = 0, bonusPoints = 0;
let correctAnswers = 0, wrongAnswers = 0;
let mathScore = 0, logicScore = 0, memoryScore = 0;
let playerName = "Player", timer = null, timeLeft = 10;
let questionAnswered = false, activeLevel = 1;
let mathQuestionNumber = 0, logicQuestionNumber = 0;
let currentMathQuestion, currentLogicQuestion;
let colorSequence = [], playerColorSequence = [];
let colorGameActive = false;
let usedMath = new Set(), usedLogic = new Set();
let audioContext;
const colors = ["red", "blue", "green", "yellow"];
function playSound(frequency, duration = 0.15, type = "sine") {
    try {
        audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
        if (audioContext.state === "suspended") audioContext.resume();
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = type;
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.15, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(
            0.01, audioContext.currentTime + duration
        );
        oscillator.connect(gain);
        gain.connect(audioContext.destination);
        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);
    } catch (e) {}
}
function correctSound() {
    playSound(700);
    setTimeout(() => playSound(900), 120);
}
function wrongSound() {
    playSound(250, 0.25, "sawtooth");
}
function completeSound() {
    [600, 800, 1000].forEach((f, i) =>
        setTimeout(() => playSound(f), i * 150)
    );
}
function createGameInfo() {
    if ($("gameExtraInfo")) return;
    const info = document.createElement("div");
    info.id = "gameExtraInfo";
    info.innerHTML =
        '<p id="timerDisplay">⏱️ Time: 10s</p>' +
        '<p id="bonusDisplay">⭐ Bonus: +0</p>';
    $("gameArea").prepend(info);
}
function updateBonusDisplay() {
    if ($("bonusDisplay"))
        $("bonusDisplay").innerText = `⭐ Bonus: +${bonusPoints}`;
}
function updateScore() {
    $("score").innerText = score;
}
function stopTimer() {
    clearInterval(timer);
    timer = null;
}
function startTimer() {
    stopTimer();
    timeLeft = 10;
    questionAnswered = false;
    updateTimerDisplay();
    timer = setInterval(() => {
        timeLeft--;
        updateTimerDisplay();
        if (timeLeft <= 3 && timeLeft > 0)
            playSound(400, 0.08, "square");
        if (timeLeft <= 0) {
            stopTimer();
            handleTimeout();
        }
    }, 1000);
}
function updateTimerDisplay() {
    if (!$("timerDisplay")) return;
    $("timerDisplay").innerText = `⏱️ Time: ${timeLeft}s`;
    $("timerDisplay").style.color =
        timeLeft <= 3 ? "#F2B9CC" : "#C4B5E8";
}
function giveBonus() {
    if (timeLeft >= 6) {
        bonusPoints++;
        updateBonusDisplay();
        playSound(1000);
        return true;
    }
    return false;
}
function getMathQuestion() {
    let q, a, x, y, op;
    do {
        x = Math.floor(Math.random() * 20) + 2;
        y = Math.floor(Math.random() * 10) + 2;
        op = ["+", "-", "×", "÷"][Math.floor(Math.random() * 4)];
        if (op === "+") [q, a] = [`${x} + ${y}`, x + y];
        if (op === "-") [q, a] = [`${x + y} - ${y}`, x];
        if (op === "×") [q, a] = [`${x} × ${y}`, x * y];
        if (op === "÷") [q, a] = [`${x * y} ÷ ${y}`, x];
    } while (usedMath.has(q));
    usedMath.add(q);
    return { question: `What is ${q}?`, answer: a };
}
function getLogicQuestion() {
    let q, a, n, step, type;
    const hard = mathScore >= 3;
    do {
        n = Math.floor(Math.random() * (hard ? 15 : 8)) + 2;
        step = Math.floor(Math.random() * 8) + 2;
        type = Math.floor(Math.random() * (hard ? 4 : 2));
        if (type === 0) {
            q = `${n}, ${n + step}, ${n + step * 2}, ${n + step * 3}, ?`;
            a = n + step * 4;
        } else if (type === 1) {
            q = `${n}, ${n * 2}, ${n * 4}, ${n * 8}, ?`;
            a = n * 16;
        } else if (type === 2) {
            q = `What comes next? ${n}, ${n + 1}, ${(n + 1) ** 2}, ${(n + 2) ** 2}, ?`;
            a = (n + 3) ** 2;
        } else {
            q = `${n * 3}, ${n * 2}, ${n}, ${n - 1}, ?`;
            a = n - 2;
        }
    } while (usedLogic.has(q));
    usedLogic.add(q);
    return { question: `What comes next? ${q}`, answer: a };
}
function showOnlyLevel(level) {
    ["level1", "level2", "level3"].forEach((id, i) => {
        $(id).style.display = i + 1 === level ? "block" : "none";
    });
    const progress = $("levelProgress");
    if (progress) progress.innerText = `LEVEL ${level} OF 3`;
    window.scrollTo({ top: 0, behavior: "smooth" });
}
function startGame() {
    playerName = $("playerName").value.trim() || "Player";
    score = bonusPoints = correctAnswers = wrongAnswers = 0;
    mathScore = logicScore = memoryScore = 0;
    mathQuestionNumber = logicQuestionNumber = 0;
    usedMath.clear();
    usedLogic.clear();
    colorSequence = [];
    playerColorSequence = [];
    colorGameActive = false;
    stopTimer();
    createGameInfo();
    $("welcome").style.display = "none";
    $("gameArea").style.display = "block";
    $("finalResult").style.display = "none";
    $("currentPlayer").innerText = playerName;
    $("score").innerText = "0";
    ["result", "logicResult", "colorResult"].forEach(id => {
        $(id).innerText = "";
    });
    $("answer").disabled = false;
    $("logicAnswer").disabled = false;
    updateBonusDisplay();
    showOnlyLevel(1);
    showNextMathQuestion();
}
function showNextMathQuestion() {
    if (mathQuestionNumber >= 5) return startLevel2();
    activeLevel = 1;
    showOnlyLevel(1);
    mathQuestionNumber++;
    currentMathQuestion = getMathQuestion();
    $("question").innerText =
        `Question ${mathQuestionNumber} / 5\n\n${currentMathQuestion.question}`;
    $("answer").value = "";
    $("answer").disabled = false;
    $("result").innerText = "🧮 One chance only!";
    startTimer();
}
function checkAnswer() {
    if (questionAnswered) return;

    const value = $("answer").value.trim();
    if (value === "")
        return $("result").innerText = "⚠️ Please enter an answer.";
    questionAnswered = true;
    stopTimer();
    $("answer").disabled = true;
    if (Number(value) === currentMathQuestion.answer) {
        score++;
        mathScore++;
        correctAnswers++;
        correctSound();
        $("result").innerText = giveBonus()
            ? "✅ Correct! +1 Point ⭐ +1 Bonus"
            : "✅ Correct! +1 Point";
    } else {
        wrongAnswers++;
        wrongSound();
        $("result").innerText = "❌ Wrong Answer! 0 Point";
    }
    updateScore();
    setTimeout(showNextMathQuestion, 800);
}
function startLevel2() {
    stopTimer();
    activeLevel = 2;
    logicQuestionNumber = 0;
    showOnlyLevel(2);
    showNextLogicQuestion();
}
function showNextLogicQuestion() {
    if (logicQuestionNumber >= 3) return startLevel3();
    activeLevel = 2;
    showOnlyLevel(2);
    logicQuestionNumber++;
    currentLogicQuestion = getLogicQuestion();
    $("logicQuestion").innerText =
        `Question ${logicQuestionNumber} / 3\n\n${currentLogicQuestion.question}`;
    $("logicAnswer").value = "";
    $("logicAnswer").disabled = false;
    $("logicResult").innerText = "🧠 One chance only!";

    startTimer();
}
function checkLogicAnswer() {
    if (questionAnswered) return;
    const value = $("logicAnswer").value.trim();
    if (value === "")
        return $("logicResult").innerText = "⚠️ Please enter an answer.";
    questionAnswered = true;
    stopTimer();
    $("logicAnswer").disabled = true;
    if (Number(value) === currentLogicQuestion.answer) {
        score++;
        logicScore++;
        correctAnswers++;
        correctSound();
        $("logicResult").innerText = giveBonus()
            ? "✅ Correct! +1 Point ⭐ +1 Bonus"
            : "✅ Correct! +1 Point";
    } else {
        wrongAnswers++;
        wrongSound();
        $("logicResult").innerText = "❌ Wrong Answer! 0 Point";
    }
    updateScore();
    setTimeout(showNextLogicQuestion, 800);
}
function handleTimeout() {
    if (questionAnswered) return;
    questionAnswered = true;
    wrongAnswers++;
    wrongSound();
    if (activeLevel === 1) {
        $("answer").disabled = true;
        $("result").innerText = "⏰ Time's Up! 0 Point";
        setTimeout(showNextMathQuestion, 800);
    } else if (activeLevel === 2) {
        $("logicAnswer").disabled = true;
        $("logicResult").innerText = "⏰ Time's Up! 0 Point";
        setTimeout(showNextLogicQuestion, 800);
    }
}
function startLevel3() {
    stopTimer();
    activeLevel = 3;
    showOnlyLevel(3);
    $("colorResult").innerText = "";
    $("colorMessage").innerText = "👀 Watch the sequence carefully...";
    colorSequence = [];
    playerColorSequence = [];
    const length = Math.floor(Math.random() * 3) + 3;
    for (let i = 0; i < length; i++) {
        colorSequence.push(
            colors[Math.floor(Math.random() * colors.length)]
        );
    }
    colorGameActive = false;
    showColorSequence(0);
}
function showColorSequence(index) {
    if (index >= colorSequence.length) {
        colorGameActive = true;
        $("colorMessage").innerText =
            "🎯 Now enter the complete sequence!";
        return;
    }
    const color = colorSequence[index];
    const button = document.querySelector(
        `.colorButton.${color}`
    );
    playColorSound(color);
    if (!button) return showColorSequence(index + 1);
    button.style.transform = "scale(1.15)";
    button.style.boxShadow = "0 0 25px white";
    setTimeout(() => {
        button.style.transform = "";
        button.style.boxShadow = "";
        setTimeout(() => showColorSequence(index + 1), 200);
    }, 500);
}
function playColorSound(color) {
    playSound({ red: 500, blue: 600, green: 700, yellow: 800 }[color]);
}
function selectColor(color) {
    if (!colorGameActive) return;
    playerColorSequence.push(color);
    playColorSound(color);
    $("colorResult").innerText =
        `Selected: ${playerColorSequence.length} / ${colorSequence.length}`;
    if (playerColorSequence.length === colorSequence.length) {
        colorGameActive = false;
        checkColorSequence();
    }
}
function checkColorSequence() {
    const correct = colorSequence.every(
        (color, i) => color === playerColorSequence[i]
    );
    if (correct) {
        score++;
        memoryScore++;
        correctAnswers++;
        bonusPoints++;
        correctSound();
        updateBonusDisplay();
        $("colorResult").innerText =
            "🎉 Correct Sequence! +1 Point ⭐ +1 Bonus";
        $("colorMessage").innerText = "🏆 Perfect Memory!";
    } else {
        wrongAnswers++;
        wrongSound();
        $("colorResult").innerText = "❌ Wrong Sequence! 0 Point";
        $("colorMessage").innerText = "Game completed!";
    }
    updateScore();
    setTimeout(finishGame, 900);
}
function finishGame() {
    stopTimer();
    colorGameActive = false;
    $("gameArea").style.display = "none";
    $("finalResult").style.display = "block";
    $("mathScoreDisplay").innerText = `${mathScore} / 5`;
    $("logicScoreDisplay").innerText = `${logicScore} / 3`;
    $("memoryScoreDisplay").innerText = `${memoryScore} / 1`;
    $("finalPlayer").innerText = playerName;
    $("finalScore").innerText = `${score} / 9 ⭐ Bonus +${bonusPoints}`;
    $("correctAnswers").innerText = correctAnswers;
    $("wrongAnswers").innerText = wrongAnswers;
    const accuracy = Math.round(correctAnswers / 9 * 100);
    $("accuracy").innerText = `${accuracy}%`;
    $("performance").innerText =
        score >= 8 ? "🔥 Excellent Performance!" :
        score >= 6 ? "👍 Good Performance!" :
        score >= 4 ? "🌱 Keep Practicing!" : "💪 Try Again!";
    const levels = [
        { name: "Math", score: mathScore, max: 5 },
        { name: "Logic", score: logicScore, max: 3 },
        { name: "Memory", score: memoryScore, max: 1 }
    ].map(level => ({
        ...level,
        percentage: Math.round(level.score / level.max * 100)
    }));
    const strongest = [...levels].sort(
        (a, b) => b.percentage - a.percentage
    )[0];
    const weakest = [...levels].sort(
        (a, b) => a.percentage - b.percentage
    )[0];
    let analysis =
        `Strongest area: ${strongest.name} (${strongest.percentage}%). ` +
        `Needs improvement: ${weakest.name} (${weakest.percentage}%).`;
    analysis += weakest.name === "Math" ? " Practise calculations." :
        weakest.name === "Logic" ? " Practise number patterns." :
        " Practise memory sequences.";
    if (bonusPoints >= 5) analysis += " ⚡ Excellent speed!";
    else if (bonusPoints >= 2) analysis += " ⚡ Good speed!";
    $("recommendation").innerText = analysis;
    $("scoreProgress").style.width = `${score / 9 * 100}%`;
    $("scorePercent").innerText = `${Math.round(score / 9 * 100)}%`;
    $("accuracyProgress").style.width = `${accuracy}%`;
    $("accuracyPercent").innerText = `${accuracy}%`
    $("difficultyBox").innerText =
        mathScore >= 4 ? "Hard" :
        mathScore >= 2 ? "Medium" : "Easy";
    const leaderboard = JSON.parse(
        localStorage.getItem("leaderboard") || "[]"
    );
    leaderboard.push({
        name: playerName,
        score: score + bonusPoints,
        baseScore: score,
        bonus: bonusPoints
    });
    leaderboard.sort((a, b) => b.score - a.score);
    localStorage.setItem(
        "leaderboard",
        JSON.stringify(leaderboard.slice(0, 3))
    );
    showLeaderboard();
    completeSound();
    window.scrollTo({ top: 0, behavior: "smooth" });
}
function showLeaderboard() {
    const box = $("leaderboard");
    if (!box) return;
    const list = JSON.parse(
        localStorage.getItem("leaderboard") || "[]"
    );
    box.innerHTML = list.length
        ? list.map((p, i) =>
            `<p>${["🥇", "🥈", "🥉"][i]} ${p.name} — ${p.score} Points (Base ${p.baseScore} + Bonus ${p.bonus})</p>`
        ).join("")
        : "<p>No players yet.</p>";
}
function playAgain() {
    stopTimer();
    colorGameActive = false;
    $("gameArea").style.display = "none";
    $("welcome").style.display = "block";
    $("finalResult").style.display = "none";
    $("playerName").value = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
}
window.onload = () => {
    createGameInfo();
    showLeaderboard();
};