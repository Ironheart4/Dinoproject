// Quiz.tsx — Interactive quiz page (randomized questions)
// Notes:
// - Fetches random questions from `/api/quiz/random` and manages quiz state, scoring, and saving scores for authenticated users
// - Questions can be text, image, or identify types (supports image-based questions)
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../lib/auth'
import { saveScore as saveScoreRequest } from '../lib/api'
import { pickAttemptQuizId, scorePercentage } from '../lib/quizScoring'
import { usePreferences } from '../lib/PreferencesProvider'
import { QUIZ_LENGTHS } from '../lib/preferences'
import { 
  Brain, FileText, Image, Dna, BarChart3, Loader2, Rocket, 
  Trophy, PartyPopper, ThumbsUp, BookOpen, RefreshCw, Check, 
  X, Save, Lightbulb, CircleCheck, Share2
} from 'lucide-react'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import SocialShare from '../components/SocialShare'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000'

interface Question {
  id: number
  quizId: number
  questionType: 'text' | 'image' | 'identify'
  questionText: string
  imageUrl?: string
  optionA: string
  optionB: string
  optionC: string
  optionD: string
  correctAnswer: 'A' | 'B' | 'C' | 'D'
  difficulty: string
}

type Stage = 'setup' | 'quiz' | 'results'

export default function Quiz() {
  const { t } = useTranslation()
  const { preferences } = usePreferences()
  useDocumentTitle(t('quiz.pageTitle'));
  const { user, token } = useAuth()
  const [stage, setStage] = useState<Stage>('setup')
  const [questions, setQuestions] = useState<Question[]>([])
  const [currentQ, setCurrentQ] = useState(0)
  const [score, setScore] = useState(0)
  const [answers, setAnswers] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [questionCount, setQuestionCount] = useState<number>(preferences.defaultQuizLength)
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null)
  const [showFeedback, setShowFeedback] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')

  async function startQuiz() {
    setLoading(true)
    try {
      const res = await fetch(`${API_BASE}/api/quiz/random?count=${questionCount}`)
      if (!res.ok) throw new Error('Failed to fetch questions')
      const data = await res.json()
      
      if (data.length === 0) {
        alert(t('quiz.noQuestions'))
        return
      }
      
      setQuestions(data)
      setStage('quiz')
      setCurrentQ(0)
      setScore(0)
      setAnswers([])
      setSelectedAnswer(null)
      setShowFeedback(false)
      setSaveStatus('idle')
    } catch (err) {
      console.error(err)
      alert(t('quiz.loadFailed'))
    } finally {
      setLoading(false)
    }
  }

  function handleAnswer(option: 'A' | 'B' | 'C' | 'D') {
    if (showFeedback) return // Prevent multiple clicks
    
    setSelectedAnswer(option)
    setShowFeedback(true)
    
    const isCorrect = option === questions[currentQ].correctAnswer
    const newScore = isCorrect ? score + 1 : score
    setScore(newScore)
    setAnswers([...answers, option])

    // Auto-advance after delay
    setTimeout(() => {
      if (currentQ < questions.length - 1) {
        setCurrentQ(currentQ + 1)
        setSelectedAnswer(null)
        setShowFeedback(false)
      } else {
        setStage('results')
        // Save score if logged in
        if (user && token) {
          saveScore(newScore)
        }
      }
    }, 1500)
  }

  async function saveScore(finalScore: number) {
    if (!token) return
    const quizId = pickAttemptQuizId(questions)
    if (!quizId) {
      setSaveStatus('error')
      return
    }
    setSaveStatus('saving')
    try {
      await saveScoreRequest(quizId, scorePercentage(finalScore, questions.length), token)
      setSaveStatus('saved')
    } catch (err) {
      console.error('Failed to save score:', err)
      setSaveStatus('error')
    }
  }

  function restartQuiz() {
    setStage('setup')
    setQuestions([])
    setCurrentQ(0)
    setScore(0)
    setAnswers([])
    setSelectedAnswer(null)
    setShowFeedback(false)
    setSaveStatus('idle')
  }

  const getOptionClass = (option: 'A' | 'B' | 'C' | 'D') => {
    if (!showFeedback) {
      return 'bg-gray-700 border-gray-600 hover:border-green-500 hover:bg-gray-600'
    }
    
    const correct = questions[currentQ].correctAnswer
    if (option === correct) {
      return 'bg-green-600 border-green-500 text-white'
    }
    if (option === selectedAnswer && option !== correct) {
      return 'bg-red-600 border-red-500 text-white'
    }
    return 'bg-gray-700 border-gray-600 opacity-50'
  }

  // SETUP STAGE
  if (stage === 'setup') {
    return (
      <div className="max-w-2xl mx-auto px-2 sm:px-0">
        <div className="text-center mb-6 sm:mb-8">
          <h2 className="text-2xl sm:text-4xl font-bold text-white mb-3 sm:mb-4 flex items-center justify-center gap-2 sm:gap-3"><Dna className="text-green-400" /> {t('quiz.title')}</h2>
          <p className="text-gray-400 text-base sm:text-lg">{t('quiz.subtitle')}</p>
        </div>

        <div className="bg-gray-800 rounded-lg p-4 sm:p-8 text-center">
          <Brain size={64} className="mx-auto text-green-400 mb-4 sm:mb-6 sm:w-24 sm:h-24" />
          
          <h3 className="text-lg sm:text-xl font-semibold text-white mb-4 sm:mb-6">{t('quiz.howMany')}</h3>
          
          <div className="flex justify-center gap-2 sm:gap-3 flex-wrap mb-6 sm:mb-8">
            {QUIZ_LENGTHS.map((count) => (
              <button
                key={count}
                onClick={() => setQuestionCount(count)}
                className={`px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-semibold transition text-sm sm:text-base ${
                  questionCount === count
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                {t('quiz.questionsCount', { count })}
              </button>
            ))}
          </div>

          <div className="bg-gray-700 rounded-lg p-4 mb-6 text-left">
            <h4 className="font-semibold text-white mb-2">{t('quiz.featuresTitle')}</h4>
            <ul className="text-gray-400 text-sm space-y-1">
              <li className="flex items-center gap-2"><FileText size={14} /> {t('quiz.featureText')}</li>
              <li className="flex items-center gap-2"><Image size={14} /> {t('quiz.featureImage')}</li>
              <li className="flex items-center gap-2"><Dna size={14} /> {t('quiz.featureIdentify')}</li>
              <li className="flex items-center gap-2"><BarChart3 size={14} /> {user ? t('quiz.featureScoreSaved') : t('quiz.featureScoreGuest')}</li>
            </ul>
          </div>

          <button
            onClick={startQuiz}
            disabled={loading}
            className="px-8 py-4 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 transition text-xl disabled:opacity-50 flex items-center gap-2 mx-auto"
          >
            {loading ? <><Loader2 className="animate-spin" size={20} /> {t('quiz.loading')}</> : <><Rocket size={20} /> {t('quiz.start')}</>}
          </button>
        </div>
      </div>
    )
  }

  // QUIZ STAGE
  if (stage === 'quiz' && questions.length > 0) {
    const q = questions[currentQ]
    const progress = ((currentQ + 1) / questions.length) * 100

    return (
      <div className="max-w-3xl mx-auto">
        {/* Progress Header */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-gray-400">
              {t('quiz.questionOf', { current: currentQ + 1, total: questions.length })}
            </span>
            <span className="text-green-400 font-semibold">
              {t('quiz.scoreLabel', { score, answered: currentQ + (showFeedback ? 1 : 0) })}
            </span>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-3">
            <div
              className="bg-green-500 h-3 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Question Card */}
        <div className="bg-gray-800 rounded-lg p-4 sm:p-8">
          {/* Difficulty Badge */}
          <div className="flex justify-between items-start mb-4">
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
              q.difficulty === 'easy' ? 'bg-green-900 text-green-300' :
              q.difficulty === 'hard' ? 'bg-red-900 text-red-300' :
              'bg-yellow-900 text-yellow-300'
            }`}>
              {q.difficulty === 'easy'
                ? t('quiz.difficulty.easy')
                : q.difficulty === 'hard'
                  ? t('quiz.difficulty.hard')
                  : t('quiz.difficulty.medium')}
            </span>
            <span className={`px-3 py-1 rounded-full text-xs flex items-center gap-1 ${
              q.questionType === 'text' ? 'bg-blue-900 text-blue-300' :
              q.questionType === 'image' ? 'bg-purple-900 text-purple-300' :
              'bg-orange-900 text-orange-300'
            }`}>
              {q.questionType === 'text' ? <FileText size={12} /> : q.questionType === 'image' ? <Image size={12} /> : <Dna size={12} />} {t(`quiz.type.${q.questionType}`)}
            </span>
          </div>

          {/* Image (if applicable) */}
          {(q.questionType === 'image' || q.questionType === 'identify') && q.imageUrl && (
            <div className="mb-6">
              <img
                src={q.imageUrl}
                alt={t('quiz.imageAlt')}
                loading="lazy"
                className="w-full max-h-64 object-contain rounded-lg bg-gray-900"
              />
            </div>
          )}

          {/* Question Text */}
          <h3 className="text-lg sm:text-2xl font-semibold text-white mb-4 sm:mb-6">{q.questionText}</h3>

          {/* Options */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            {(['A', 'B', 'C', 'D'] as const).map((opt) => (
              <button
                key={opt}
                onClick={() => handleAnswer(opt)}
                disabled={showFeedback}
                className={`p-4 text-left rounded-lg border-2 transition font-medium ${getOptionClass(opt)} disabled:cursor-not-allowed`}
              >
                <span className="font-bold mr-2">{opt}.</span>
                {q[`option${opt}` as keyof Question]}
                {showFeedback && opt === q.correctAnswer && (
                  <Check size={16} className="ml-2 inline" />
                )}
                {showFeedback && opt === selectedAnswer && opt !== q.correctAnswer && (
                  <X size={16} className="ml-2 inline" />
                )}
              </button>
            ))}
          </div>

          {/* Feedback */}
          {showFeedback && (
            <div className={`mt-6 p-4 rounded-lg text-center ${
              selectedAnswer === q.correctAnswer
                ? 'bg-green-900/50 text-green-300'
                : 'bg-red-900/50 text-red-300'
            }`}>
              {selectedAnswer === q.correctAnswer ? (
                <p className="text-lg font-semibold flex items-center justify-center gap-2"><PartyPopper size={20} /> {t('quiz.correct')}</p>
              ) : (
                <p className="text-lg font-semibold flex items-center justify-center gap-2">
                  <X size={20} /> {t('quiz.incorrectAnswer', {
                    letter: q.correctAnswer,
                    answer: String(q[`option${q.correctAnswer}` as keyof Question]),
                  })}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    )
  }

  // RESULTS STAGE
  if (stage === 'results') {
    const percentage = scorePercentage(score, questions.length)
    const getMessage = () => {
      if (percentage >= 90) return { icon: Trophy, text: t('quiz.result.expert'), color: 'text-yellow-400' }
      if (percentage >= 70) return { icon: PartyPopper, text: t('quiz.result.great'), color: 'text-green-400' }
      if (percentage >= 50) return { icon: ThumbsUp, text: t('quiz.result.notBad'), color: 'text-blue-400' }
      return { icon: BookOpen, text: t('quiz.result.keepStudying'), color: 'text-purple-400' }
    }
    const result = getMessage()
    const ResultIcon = result.icon

    return (
      <div className="max-w-2xl mx-auto text-center">
        <div className="bg-gray-800 rounded-lg p-8">
          <ResultIcon size={96} className={`mx-auto mb-4 ${result.color}`} />
          <h2 className="text-3xl font-bold text-white mb-2">{t('quiz.complete')}</h2>
          <p className="text-gray-400 mb-6">{result.text}</p>

          <div className="bg-gradient-to-r from-green-600 to-green-700 rounded-lg p-8 mb-6">
            <div className="text-6xl font-bold text-white mb-2">
              {score}/{questions.length}
            </div>
            <div className="text-2xl text-green-200">{percentage}%</div>
          </div>

          {saveStatus === 'saving' && (
            <p className="text-gray-400 mb-4 flex items-center justify-center gap-2"><Save size={16} className="animate-pulse" /> {t('quiz.savingScore')}</p>
          )}

          {user && saveStatus === 'saved' && (
            <p className="text-green-400 mb-4 flex items-center justify-center gap-2"><CircleCheck size={16} /> {t('quiz.scoreSaved')}</p>
          )}

          {user && saveStatus === 'error' && (
            <div role="alert" className="mb-4 flex flex-col items-center gap-2 text-red-400">
              <p className="flex items-center justify-center gap-2"><X size={16} /> {t('quiz.scoreSaveError')}</p>
              <button
                type="button"
                onClick={() => void saveScore(score)}
                className="inline-flex items-center gap-2 rounded-lg border border-red-500/60 px-3 py-1.5 text-sm font-semibold text-red-200 transition hover:bg-red-900/30"
              >
                <RefreshCw size={14} /> {t('quiz.retrySave')}
              </button>
            </div>
          )}

          {!user && (
            <p className="text-yellow-400 mb-4 flex items-center justify-center gap-2">
              <Lightbulb size={16} /> <Link to="/login" className="underline">{t('nav.login')}</Link> {t('quiz.loginToSave')}
            </p>
          )}

          {/* Answer Summary */}
          <div className="bg-gray-700 rounded-lg p-4 mb-6 text-left">
            <h4 className="font-semibold text-white mb-3">{t('quiz.summary')}</h4>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, i) => (
                <div
                  key={i}
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                    answers[i] === q.correctAnswer
                      ? 'bg-green-600 text-white'
                      : 'bg-red-600 text-white'
                  }`}
                  title={t('quiz.summaryItem', {
                    number: i + 1,
                    result: answers[i] === q.correctAnswer
                      ? t('quiz.correctShort')
                      : t('quiz.wrongShort'),
                  })}
                >
                  {i + 1}
                </div>
              ))}
            </div>
          </div>

          {/* Share Results */}
          <div className="mb-6">
            <p className="text-gray-400 text-sm mb-2 flex items-center justify-center gap-1">
              <Share2 size={14} /> {t('quiz.shareLabel')}
            </p>
            <SocialShare
              title={t('quiz.shareTitle')}
              text={t('quiz.shareText', {
                score,
                total: questions.length,
                percentage,
              })}
              hashtags={['DinoProject', 'DinosaurQuiz', 'DinoTrivia']}
              variant="icons"
              className="justify-center"
            />
          </div>

          <div className="flex gap-4 justify-center">
            <button
              onClick={restartQuiz}
              className="px-8 py-3 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 transition flex items-center gap-2"
            >
              <RefreshCw size={18} /> {t('quiz.tryAgain')}
            </button>
            <Link
              to="/encyclopedia"
              className="px-8 py-3 bg-gray-600 text-white font-bold rounded-lg hover:bg-gray-500 transition flex items-center gap-2"
            >
              <BookOpen size={18} /> {t('quiz.studyMore')}
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return null
}
