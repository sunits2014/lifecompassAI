"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import Image from "next/image";
import HomeIcon from "./HomeIcon";
import { recentAnswers, topics } from "./home-data";
import "./LifeCompassHome.css";
import Link from "next/dist/client/link";

export default function LifeCompassHome() {
  const [question, setQuestion] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function handleAsk(askedQuestion: string) {
    window.alert(`Your question: ${askedQuestion}`);
  }

  function submitQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion) {
      inputRef.current?.focus();
      return;
    }
    handleAsk(trimmedQuestion);
  }

  function chooseTopic(prompt: string) {
    setQuestion(prompt);
    inputRef.current?.focus();
  }

  return (
    <div className="lifecompass">
      <header className="lifecompass__header">
        <Link className="lifecompass__brand" href="#home" aria-label="LifeCompass home">
          <Image
            src="/logo.png"
            alt=""
            aria-hidden="true"
            width={40}
            height={40}
            className="lifecompass__brand-logo"
          />
          <span>LifeCompass AI</span>
        </Link>
        {/* <button
          className="lifecompass__saved-link"
          type="button"
          onClick={() => window.alert("Saved answers will be available here.")}
        >
          Saved answers
        </button> */}
      </header>

      <main className="lifecompass__main" id="home">
        <section className="lifecompass__intro" aria-labelledby="lifecompass-title">
          <h1 id="lifecompass-title">What can we help you with today?</h1>
          <p>Clear answers, with trusted sources.</p>
        </section>

        <form className="lifecompass__search" onSubmit={submitQuestion}>
          <label className="sr-only" htmlFor="lifecompass-question">
            Ask a question in your own words
          </label>
          <input
            ref={inputRef}
            id="lifecompass-question"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask a question in your own words"
          />
          <button type="submit">Ask</button>
        </form>

        <section className="lifecompass__topics" aria-label="Choose a topic">
          {topics.map((topic) => (
            <button
              className="lifecompass__topic"
              key={topic.id}
              type="button"
              onClick={() => chooseTopic(topic.prompt)}
            >
              <HomeIcon
                name={topic.icon}
                size={40}
                className={`lifecompass__topic-icon lifecompass__topic-icon--${topic.id}`}
              />
              <span className="lifecompass__topic-title">{topic.label}</span>
              <span className="lifecompass__topic-description">{topic.description}</span>
            </button>
          ))}
        </section>

        <section className="lifecompass__recent" aria-labelledby="recent-title">
          <h2 id="recent-title">Recent answers</h2>
          <ul>
            {recentAnswers.map((answer) => (
              <li key={answer}>
                <button
                  className="lifecompass__recent-question"
                  type="button"
                  onClick={() => handleAsk(answer)}
                >
                  {answer}
                </button>
                <span className="lifecompass__source-status">
                  <HomeIcon name="check" size={19} />
                  Sources included
                </span>
              </li>
            ))}
          </ul>
        </section>

        <p className="lifecompass__trust">
          <HomeIcon name="check" size={30} />
          <span>We show the sources behind each answer.</span>
        </p>

        <footer className="lifecompass__footer">
          For guidance only. Check official sources for important decisions.
        </footer>
      </main>
    </div>
  );
}
