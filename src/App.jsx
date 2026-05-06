import React, { useState, useEffect } from 'react';
import './App.css';
import axios from 'axios';

const TASKS_STORAGE_KEY = 'tasks-list-project-web';

function App() {
  // Состояния для API
  const [rates, setRates] = useState({});
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Загрузка задач из localStorage при инициализации
  const [todos, setTodos] = useState(() => {
    const storedTasks = localStorage.getItem(TASKS_STORAGE_KEY);
    if (storedTasks) {
      try {
        const parsedTasks = JSON.parse(storedTasks);
        return Array.isArray(parsedTasks) ? parsedTasks : [];
      } catch (err) {
        console.error('Ошибка при чтении задач:', err.message);
        return [];
      }
    }
    return [];
  });
  
  const [newTask, setNewTask] = useState('');

  // Сохранение задач в localStorage при изменении
  useEffect(() => {
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(todos));
  }, [todos]);

  // Загрузка данных из API (валюты и погода)
  useEffect(() => {
    async function fetchAllData() {
      try {
        // Получаем курсы валют
        const currencyResponse = await axios.get(
          'https://www.cbr-xml-daily.ru/daily_json.js'
        );

        if (!currencyResponse.data || !currencyResponse.data.Valute) {
          throw new Error('Нет данных о валюте.');
        }

        const USDrate = currencyResponse.data.Valute.USD.Value.toFixed(4).replace('.', ',');
        const EURrate = currencyResponse.data.Valute.EUR.Value.toFixed(4).replace('.', ',');

        setRates({ USDrate, EURrate });

        // Функция для получения погоды через Open-Meteo (работает в РФ, без ключа)
        const getWeather = async (lat, lon) => {
          const weatherResponse = await axios.get(
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`
          );
          if (!weatherResponse.data || !weatherResponse.data.current_weather) {
            throw new Error('Нет данных о погоде.');
          }
          setWeatherData(weatherResponse.data.current_weather);
        };

        // Пробуем получить геолокацию, если не получается — Москва
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              getWeather(position.coords.latitude, position.coords.longitude);
            },
            () => {
              // Отказ в геолокации — показываем Москву
              getWeather(55.7558, 37.6173);
            }
          );
        } else {
          // Браузер не поддерживает геолокацию — Москва
          getWeather(55.7558, 37.6173);
        }

      } catch (err) {
        console.error(err);
        setError('Ошибка загрузки данных.');
      } finally {
        setLoading(false);
      }
    }

    fetchAllData();
  }, []);

  // Функции для to-do list
  const addTask = (e) => {
    e.preventDefault();
    if (newTask.trim()) {
      const newItem = {
        id: Math.random().toString(36).substr(2, 9),
        task: newTask,
        complete: false
      };
      setTodos([...todos, newItem]);
      setNewTask('');
    }
  };

  const removeTask = (id) => {
    setTodos(todos.filter((todo) => todo.id !== id));
  };

  const handleToggle = (id) => {
    setTodos(
      todos.map((task) =>
        task.id === id ? { ...task, complete: !task.complete } : task
      )
    );
  };

  return (
    <div className="App">
      {/* Блок с курсами валют и погодой */}
      {loading && <p>Загрузка...</p>}
      {!loading && error && <p style={{ color: 'red' }}>{error}</p>}
      {!loading && !error && (
        <div className='info'>
          <div className='money'>
            <div id="USD">
              Доллар США $ — {rates.USDrate} руб.
            </div>
            <div id="EUR">
              Евро € — {rates.EURrate} руб.
            </div>
          </div>
          
          {weatherData && (
            <div className="weather-info">
              <div>
                Погода сегодня: <br />
                🌡️ {weatherData.temperature}°C {' '}
                ༄.° {weatherData.windspeed} км/ч
              </div>
            </div>
          )}
        </div>
      )}

      {/* To-Do List */}
      <header>
        <h1 className='list-header'>Список задач: {todos.length}</h1>
      </header>

      {/* Форма добавления задачи */}
      <form onSubmit={addTask} className="add-task-form">
        <input
          type="text"
          value={newTask}
          onChange={(e) => setNewTask(e.target.value)}
          placeholder="Введите новую задачу"
        />
        <button type="submit">Добавить</button>
      </form>

      {/* Список задач */}
      <div className="todos-list">
        {todos.map((todo) => (
          <div key={todo.id} className="item-todo">
            <input
              type="checkbox"
              checked={todo.complete}
              onChange={() => handleToggle(todo.id)}
            />
            <span className={`item-text ${todo.complete ? 'strike' : ''}`}>
              {todo.task}
            </span>
            <span 
              className="item-delete"
              onClick={() => removeTask(todo.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  removeTask(todo.id);
                }
              }}
            >
              🗑️
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;