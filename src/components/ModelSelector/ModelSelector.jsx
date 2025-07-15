import React, { useState, useEffect } from 'react';
import { getAvailableModels } from '../../services/ollamaService';
import './ModelSelector.css';

/**
 * Компонент для выбора модели ИИ из доступных в Ollama.
 * 
 * @param {Object} props - Свойства компонента
 * @param {string} props.selectedModel - Текущая выбранная модель
 * @param {Function} props.onModelChange - Функция обратного вызова при изменении модели
 * @returns {React.ReactElement} Компонент выбора модели
 */
const ModelSelector = ({ selectedModel, onModelChange }) => {
  const [models, setModels] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Загружаем список доступных моделей при монтировании компонента
  useEffect(() => {
    const fetchModels = async () => {
      try {
        setIsLoading(true);
        const availableModels = await getAvailableModels();
        setModels(availableModels);
        
        // Если текущая модель не найдена в списке, выбираем первую доступную
        if (availableModels.length > 0 && !availableModels.includes(selectedModel)) {
          onModelChange(availableModels[0]);
        }
      } catch (err) {
        setError('Не удалось загрузить список моделей. Убедитесь, что Ollama запущен.');
        console.error('Ошибка при загрузке моделей:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchModels();
  }, [selectedModel, onModelChange]);

  // Обработчик изменения модели
  const handleModelChange = (e) => {
    onModelChange(e.target.value);
  };

  return (
    <div className="model-selector">
      <label htmlFor="model-select">Модель ИИ:</label>
      <select 
        id="model-select"
        value={selectedModel}
        onChange={handleModelChange}
        disabled={isLoading || models.length === 0}
        data-testid="model-select"
      >
        {models.length === 0 && <option value="">Нет доступных моделей</option>}
        {models.map(model => (
          <option key={model} value={model}>{model}</option>
        ))}
      </select>
      {isLoading && <span className="loading-indicator">Загрузка моделей...</span>}
      {error && <span className="error-message">{error}</span>}
    </div>
  );
};

export default ModelSelector;
