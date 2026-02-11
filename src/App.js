import React, { useState, useEffect, useRef } from 'react';
import './App.css';

function App() {
  const [artist, setArtist] = useState("sh");
  const [messages, setMessages] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState("chat");
  const [visibleCount, setVisibleCount] = useState(30);
  
  const [matchIndices, setMatchIndices] = useState([]);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(-1);
  
  const chatListRef = useRef(null);

  useEffect(() => {
    fetch(`/assets/data/${artist}_data.json`)
      .then(res => res.json())
      .then(data => {
        setMessages(data);
        setVisibleCount(30);
        setSearchTerm(""); 
      })
      .catch(err => console.error("데이터 로드 실패:", err));
  }, [artist]);

  useEffect(() => {
    const term = searchTerm.trim();
    if (term) {
      const indices = [];
      messages.forEach((m, idx) => {
        // content가 있을 때만 검색 실행 (에러 방지)
        if (m.content && typeof m.content === 'string' && m.content.includes(term)) {
          indices.push(idx);
        }
      });
      setMatchIndices(indices);
      setCurrentMatchIndex(indices.length > 0 ? 0 : -1);
    } else {
      setMatchIndices([]);
      setCurrentMatchIndex(-1);
    }
  }, [searchTerm, messages]);

  useEffect(() => {
    if (currentMatchIndex !== -1 && matchIndices[currentMatchIndex] !== undefined) {
      const targetIdx = matchIndices[currentMatchIndex];
      const element = document.getElementById(`msg-${targetIdx}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [currentMatchIndex, matchIndices]);

  const activeDates = [...new Set(messages.map(m => m.date ? m.date.split(' ')[0] : ""))].filter(Boolean).sort();

  const scrollToDate = (selectedDate) => {
    const element = document.getElementById(`date-${selectedDate}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const formatDateHeader = (dateStr) => {
    if (!dateStr) return "";
    try {
      const date = new Date(dateStr.split(' ')[0]);
      return date.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
    } catch (e) {
      return dateStr;
    }
  };

  const highlightText = (text, highlight) => {
    if (!text) return "";
    if (!highlight || !highlight.trim()) return text;
    try {
      const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
      return parts.map((part, i) => 
        part.toLowerCase() === highlight.toLowerCase() 
          ? <mark key={i} className="highlight">{part}</mark> 
          : part
      );
    } catch (e) {
      return text;
    }
  };

  const handleNextMatch = () => {
    if (matchIndices.length > 0) {
      setCurrentMatchIndex(prev => (prev + 1) % matchIndices.length);
    }
  };

  const handlePrevMatch = () => {
    if (matchIndices.length > 0) {
      setCurrentMatchIndex(prev => (prev - 1 + matchIndices.length) % matchIndices.length);
    }
  };

  const galleryMedia = messages.filter(m => (m.type === 'image' || m.type === 'video') && m.fileName);

  return (
    <div className={`app-container ${artist}`}>
      <header className="header">
        <div className="artist-selector">
          <button className={artist === 'sh' ? 'active' : ''} onClick={() => setArtist('sh')}>이승협</button>
          <button className={artist === 'hs' ? 'active' : ''} onClick={() => setArtist('hs')}>유회승</button>
        </div>
        
        <div className="header-main">
          <h1>{artist === 'sh' ? '혀비' : '유말랑'}</h1>
          <button className="view-toggle" onClick={() => setViewMode(viewMode === 'chat' ? 'gallery' : 'chat')}>
            {viewMode === 'chat' ? '갤러리 모드' : '채팅 모드'}
          </button>
        </div>

        <div className="tools">
          <div className="search-box">
            <input 
              type="text" 
              className="search-bar" 
              placeholder="대화 내용 찾기..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && matchIndices.length > 0 && (
              <div className="search-nav">
                <span className="search-count">{currentMatchIndex + 1}/{matchIndices.length}</span>
                <button onClick={handlePrevMatch}>∧</button>
                <button onClick={handleNextMatch}>∨</button>
              </div>
            )}
          </div>
          
          {viewMode === 'chat' && (
            <div className="calendar-container">
              <span className="info-label">버블 온 날짜:</span>
              <select className="date-select" onChange={(e) => scrollToDate(e.target.value)}>
                <option value="">날짜 선택</option>
                {activeDates.map(date => (
                  <option key={date} value={date}>📅 {date}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </header>

      <main className={viewMode === 'chat' ? "chat-list" : "gallery-grid-container"}>
        {viewMode === 'chat' ? (
          messages.map((msg, idx) => {
            const dateOnly = msg.date ? msg.date.split(' ')[0] : "";
            const isNewDay = idx === 0 || (messages[idx - 1].date && messages[idx - 1].date.split(' ')[0] !== dateOnly);
            const isAudio = msg.type === 'audio' || (artist === 'hs' && msg.content && msg.content.includes("(음성)"));
            const isMatched = searchTerm && msg.content && msg.content.includes(searchTerm);
            const isCurrentFocus = currentMatchIndex !== -1 && matchIndices[currentMatchIndex] === idx;
            
            return (
              <React.Fragment key={idx}>
                {isNewDay && (
                  <div className="date-divider" id={`date-${dateOnly}`}>
                    <span>{formatDateHeader(msg.date)}</span>
                  </div>
                )}
                <div className={`message-row ${isMatched ? 'match-row' : ''} ${isCurrentFocus ? 'current-focus' : ''}`} id={`msg-${idx}`}>
                  <div className="profile-area">
                    <img src={artist === 'sh' ? '/assets/sh_profile.jpg' : '/assets/hs_profile.jpg'} alt="profile" />
                  </div>
                  <div className="content-area">
                    <span className="sender-name">{msg.sender}</span>
                    <div className="bubble-row">
                      {isAudio && msg.fileName ? (
                        <div className="voice-bubble">
                          <audio controls src={`/assets/videos/${msg.fileName}`} />
                        </div>
                      ) : msg.type === 'image' && msg.fileName ? (
                        <div className="media-transparent">
                          <img src={`/assets/images/${msg.fileName}`} alt="" loading="lazy" />
                        </div>
                      ) : msg.type === 'video' && msg.fileName ? (
                        <div className="media-transparent">
                          <video src={`/assets/videos/${msg.fileName}`} controls />
                        </div>
                      ) : (
                        <div className="bubble text">
                          {highlightText(msg.content, searchTerm)}
                        </div>
                      )}
                      <span className="time-tag">{msg.date ? msg.date.split(' ')[1] : ""}</span>
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })
        ) : (
          <div className="gallery-wrapper">
            <div className="gallery-grid">
              {galleryMedia.slice(0, visibleCount).map((msg, idx) => (
                <div className="gallery-item" key={idx}>
                  {msg.type === 'image' 
                    ? <img src={`/assets/images/${msg.fileName}`} alt="" loading="lazy" />
                    : <video src={`/assets/videos/${msg.fileName}`} />}
                </div>
              ))}
            </div>
            {visibleCount < galleryMedia.length && (
              <button className="load-more-btn" onClick={() => setVisibleCount(v => v + 30)}>더보기</button>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;