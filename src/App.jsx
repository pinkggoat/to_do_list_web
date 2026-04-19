import React, { useState, useEffect } from 'react';
import './App.css';
import axios from 'axios';

const TASKS_STORAGE_KEY = 'tasks-list-project-web';
const weatherApiKey = 'c7616da4b68205c2f3ae73df2c31d177';

function App() {
  // Состояния для API
  const [rates, setRates] = useState({});
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Загрузка задач из localStorage при инициализации (исправлено для ESLint)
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

        // Получаем геолокацию и погоду
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;
            
            const weatherResponse = await axios.get(
              `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${weatherApiKey}&lang=ru`
            );

            if (!weatherResponse.data.main) {
              throw new Error('Нет данных о погоде.');
            }

            setWeatherData(weatherResponse.data);
          },
          (err) => {
            console.error('Ошибка геолокации:', err);
            setError('Не удалось определить местоположение');
          }
        );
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
                🌡️ {(weatherData.main.temp - 273.15).toFixed(1)}°C {' '}
                ༄.° {weatherData.wind.speed} м/с {' '}
                ☁️ {weatherData.clouds.all}%
              </div>
              <img 
                className='weather-icon' 
                src={`http://openweathermap.org/img/w/${weatherData.weather[0].icon}.png`} 
                alt="Иконка погоды"
              />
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