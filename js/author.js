import * as storage from "./storage.js";
import { renderLibrary } from "./library.js";

export function initAuthor(existingId = null) {
  const container = document.getElementById("author-editor");
  let capsule;

  // بارگذاری کپسول موجود
  if (existingId) {
    capsule = storage.load(`pc_capsule_${existingId}`);
    if (!capsule) existingId = null;
  }

  if (!existingId) {
    const id = "c" + Date.now();
    capsule = {
      id,
      meta: {
        title: "",
        subject: "",
        level: "Beginner",
        description: "",
        updatedAt: new Date().toISOString(),
      },
      notes: [],
      flashcards: [],
      quiz: [],
    };
  }

  renderForm();

  // تابع اصلی ساخت فرم
  function renderForm() {
    container.innerHTML = `
      <form id="author-form">
        <div class="row mb-3">
          <div class="col-md-6">
            <h6>Meta</h6>
            <div class="mb-2">
              <label class="form-label" for="title">Title</label>
              <input type="text" id="title" class="form-control" value="${capsule.meta.title}" required aria-required="true">
            </div>
            <div class="mb-2">
              <label class="form-label" for="subject">Subject</label>
              <input type="text" id="subject" class="form-control" value="${capsule.meta.subject}">
            </div>
            <div class="mb-2">
              <label class="form-label" for="level">Level</label>
              <select id="level" class="form-select">
                <option value="Beginner" ${capsule.meta.level==="Beginner"?"selected":""}>Beginner</option>
                <option value="Intermediate" ${capsule.meta.level==="Intermediate"?"selected":""}>Intermediate</option>
                <option value="Advanced" ${capsule.meta.level==="Advanced"?"selected":""}>Advanced</option>
              </select>
            </div>
            <div class="mb-2">
              <label class="form-label" for="description">Description</label>
              <textarea id="description" class="form-control">${capsule.meta.description}</textarea>
            </div>
          </div>

          <div class="col-md-6">
            <h6>Notes</h6>
            <textarea id="notes-editor" class="form-control overflow-auto" 
                      style="height:200px;" placeholder="Write notes here..." aria-label="Notes editor"></textarea>
          </div>
        </div>

        <div class="row mb-3">
          <div class="col-md-6">
            <fieldset aria-labelledby="quiz-label">
              <legend id="quiz-label">Quiz</legend>
              <div id="quiz-editor"></div>
              <button type="button" id="add-quiz" class="btn btn-sm btn-primary mt-2" aria-label="Add a quiz question">Add Question</button>
            </fieldset>
          </div>

          <div class="col-md-6">
            <fieldset aria-labelledby="flashcards-label">
              <legend id="flashcards-label">Flashcards</legend>
              <div id="flashcards-editor"></div>
              <button type="button" id="add-flashcard" class="btn btn-sm btn-primary mt-2" aria-label="Add a flashcard">Add Flashcard</button>
            </fieldset>
          </div>
        </div>

        <div class="d-flex gap-2 mb-2">
          <button type="submit" class="btn btn-success btn-sm">Save Capsule</button>
          <button type="button" class="btn btn-secondary btn-sm back">Back</button>
        </div>

        <div id="author-msg" role="alert" aria-live="polite"></div>
      </form>
    `;

    // دکمه برگشت
    container.querySelector(".back").onclick = () => {
      document.querySelector("#library").style.display = "block";
      document.querySelector("#author").style.display = "none";
      renderLibrary();
    };

    // دکمه افزودن فلش‌کارت و سوال
    document.getElementById("add-flashcard").onclick = () => {
      capsule.flashcards.push({ front: "", back: "" });
      renderFlashcards();
    };
    document.getElementById("add-quiz").onclick = () => {
      capsule.quiz.push({
        question: "",
        choices: ["", "", "", ""],
        correct: 0,
        explanation: "",
      });
      renderQuiz();
    };

    // کنترل فرم
    const form = document.getElementById("author-form");
    const msg = document.getElementById("author-msg");
    const notesEditor = document.getElementById("notes-editor");

    // مقداردهی اولیه به نوت‌ها
    notesEditor.value = capsule.notes.join("\n");
    notesEditor.oninput = (e) => {
      capsule.notes = e.target.value.split("\n").map((line) => line.trim());
    };

    // ذخیره کپسول
    form.onsubmit = (e) => {
      e.preventDefault();
      capsule.meta.title = form.title.value || "Untitled";
      capsule.meta.subject = form.subject.value;
      capsule.meta.level = form.level.value;
      capsule.meta.description = form.description.value;
      capsule.meta.updatedAt = new Date().toISOString();

      capsule.notes = capsule.notes.filter((n) => n.trim() !== "");
      capsule.flashcards = capsule.flashcards.filter(
        (f) => f.front.trim() !== "" || f.back.trim() !== ""
      );
      capsule.quiz = capsule.quiz.filter(
        (q) => q.question.trim() !== "" && q.choices.some((c) => c.trim() !== "")
      );

      if (
        capsule.notes.length === 0 &&
        capsule.flashcards.length === 0 &&
        capsule.quiz.length === 0
      ) {
        msg.innerHTML = `<div class="alert alert-warning">Add at least one note, flashcard or quiz question.</div>`;
        return;
      }

      storage.save(`pc_capsule_${capsule.id}`, capsule);

      let index = storage.load("pc_capsules_index", []);
      const existIndex = index.findIndex((c) => c.id === capsule.id);
      const entry = {
        id: capsule.id,
        title: capsule.meta.title,
        subject: capsule.meta.subject,
        level: capsule.meta.level,
        updatedAt: capsule.meta.updatedAt,
      };
      if (existIndex >= 0) index[existIndex] = entry;
      else index.push(entry);
      storage.save("pc_capsules_index", index);

      msg.innerHTML = `<div class="alert alert-success">Capsule saved!</div>`;
      setTimeout(() => {
        document.querySelector("#library").style.display = "block";
        document.querySelector("#author").style.display = "none";
        renderLibrary();
        msg.innerHTML = "";
      }, 1000);
    };

    function renderFlashcards() {
      const flashContainer = document.getElementById("flashcards-editor");
      flashContainer.innerHTML = capsule.flashcards
        .map(
          (f, i) => `
        <div class="input-group mb-1" role="group" aria-label="Flashcard ${i+1}">
          <input type="text" class="form-control form-control-sm front-input" placeholder="Front" data-index="${i}" value="${f.front}" aria-label="Flashcard front ${i+1}">
          <input type="text" class="form-control form-control-sm back-input" placeholder="Back" data-index="${i}" value="${f.back}" aria-label="Flashcard back ${i+1}">
          <button type="button" class="btn btn-outline-danger btn-sm remove-flash" data-index="${i}" aria-label="Remove flashcard ${i+1}">X</button>
        </div>
      `
        )
        .join("");

      flashContainer.querySelectorAll(".front-input").forEach((input) => {
        input.oninput = (e) =>
          (capsule.flashcards[parseInt(input.dataset.index)].front =
            e.target.value);
      });
      flashContainer.querySelectorAll(".back-input").forEach((input) => {
        input.oninput = (e) =>
          (capsule.flashcards[parseInt(input.dataset.index)].back =
            e.target.value);
      });
      flashContainer.querySelectorAll(".remove-flash").forEach((btn) => {
        btn.onclick = () => {
          capsule.flashcards.splice(parseInt(btn.dataset.index), 1);
          renderFlashcards();
        };
      });
    }

    function renderQuiz() {
      const quizContainer = document.getElementById("quiz-editor");
      quizContainer.innerHTML = capsule.quiz
        .map(
          (q, i) => `
        <fieldset class="border p-2 mb-2" role="group" aria-labelledby="quiz-question-${i}">
          <legend id="quiz-question-${i}">Question ${i+1}</legend>
          <input type="text" class="form-control form-control-sm mb-2 question-input" placeholder="Question" data-index="${i}" value="${q.question}" aria-label="Question ${i+1}">
          <div class="row mb-2">
            ${q.choices
              .map(
                (c, j) => `
              <div class="col-12 col-md-6 mb-1">
                <div class="input-group">
                  <span class="input-group-text">${["A","B","C","D"][j]}</span>
                  <input type="text" class="form-control form-control-sm choice-input" data-qindex="${i}" data-cindex="${j}" value="${c}" aria-label="Choice ${["A","B","C","D"][j]} for question ${i+1}">
                </div>
              </div>`
              )
              .join("")}
          </div>
          <input type="text" class="form-control form-control-sm mb-2 explanation-input" placeholder="Explanation" data-index="${i}" value="${q.explanation || ""}" aria-label="Explanation for question ${i+1}">
          <label for="correct-select-${i}" class="form-label visually-hidden">Correct choice for question ${i+1}</label>
          <select id="correct-select-${i}" class="form-select form-select-sm mb-2 correct-select" data-index="${i}" aria-label="Select correct choice for question ${i+1}">
            ${q.choices
              .map(
                (c, j) =>
                  `<option value="${j}" ${
                    q.correct === j ? "selected" : ""
                  }>Choice ${["A","B","C","D"][j]}</option>`
              )
              .join("")}
          </select>
          <button type="button" class="btn btn-outline-danger btn-sm remove-quiz" data-index="${i}" aria-label="Remove question ${i+1}">Remove Question</button>
        </fieldset>
      `
        )
        .join("");

      quizContainer.querySelectorAll(".question-input").forEach((input) => {
        input.oninput = (e) =>
          (capsule.quiz[parseInt(input.dataset.index)].question =
            e.target.value);
      });
      quizContainer.querySelectorAll(".choice-input").forEach((input) => {
        input.oninput = (e) =>
          (capsule.quiz[parseInt(input.dataset.qindex)].choices[
            parseInt(input.dataset.cindex)
          ] = e.target.value);
      });
      quizContainer.querySelectorAll(".correct-select").forEach((sel) => {
        sel.onchange = (e) =>
          (capsule.quiz[parseInt(sel.dataset.index)].correct = parseInt(
            sel.value
          ));
      });
      quizContainer.querySelectorAll(".explanation-input").forEach((input) => {
        input.oninput = (e) =>
          (capsule.quiz[parseInt(input.dataset.index)].explanation =
            e.target.value);
      });
      quizContainer.querySelectorAll(".remove-quiz").forEach((btn) => {
        btn.onclick = () => {
          capsule.quiz.splice(parseInt(btn.dataset.index), 1);
          renderQuiz();
        };
      });
    }
  }
}
