from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import tempfile
import logging
from datetime import datetime
import json
import re
from collections import Counter
import numpy as np
from typing import Dict, List, Optional, Tuple

# Document processing
import fitz  # PyMuPDF
from docx import Document
import spacy
from sentence_transformers import SentenceTransformer
import openai
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import nltk
from nltk.sentiment import SentimentIntensityAnalyzer
from dotenv import load_dotenv
app = Flask(__name__)
CORS(app)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize AI Models
try:
    # Load spaCy model for NER and linguistic analysis
    nlp = spacy.load("en_core_web_sm")
    
    # Load sentence transformer for semantic similarity
    sentence_model = SentenceTransformer('all-MiniLM-L6-v2')
    
    # Initialize NLTK components
    try:
        nltk.data.find('vader_lexicon')
    except LookupError:
        nltk.download('vader_lexicon')
    
    sentiment_analyzer = SentimentIntensityAnalyzer()
    
    # Set OpenAI API key (optional - fallback to rule-based if not available)
    load_dotenv()
    openai.api_key = os.getenv('OPENAI_API_KEY')
    
    logger.info("AI models loaded successfully")
    
except Exception as e:
    logger.error(f"Error loading AI models: {e}")
    nlp = None
    sentence_model = None
    sentiment_analyzer = None

class AIResumeAnalyzer:
    """Advanced AI-powered resume analyzer using multiple ML models"""
    
    def __init__(self):
        self.job_role_embeddings = self._initialize_job_role_embeddings()
        self.skill_categories = self._load_skill_taxonomy()
        self.experience_patterns = self._compile_experience_patterns()
        
    def _initialize_job_role_embeddings(self):
        """Create embeddings for job roles using sentence transformer"""
        job_roles = [
            "Frontend Developer", "Backend Developer", "Full Stack Developer",
            "Data Scientist", "Machine Learning Engineer", "DevOps Engineer",
            "Mobile Developer", "Software Architect", "UI/UX Designer",
            "Product Manager", "QA Engineer", "Cloud Engineer"
        ]
        
        if sentence_model:
            embeddings = sentence_model.encode(job_roles)
            return dict(zip(job_roles, embeddings))
        return {}
    
    def _load_skill_taxonomy(self):
        """Comprehensive skill taxonomy with semantic relationships"""
        return {
            'programming_languages': {
                'keywords': ['python', 'javascript', 'typescript', 'java', 'c++', 'c#', 'go', 'rust', 'swift', 'kotlin'],
                'weight': 1.0
            },
            'frontend_frameworks': {
                'keywords': ['react', 'vue', 'angular', 'svelte', 'next.js', 'nuxt', 'gatsby'],
                'weight': 0.9
            },
            'backend_frameworks': {
                'keywords': ['django', 'flask', 'fastapi', 'express', 'nest.js', 'spring', 'asp.net'],
                'weight': 0.9
            },
            'databases': {
                'keywords': ['postgresql', 'mysql', 'mongodb', 'redis', 'elasticsearch', 'cassandra'],
                'weight': 0.8
            },
            'cloud_platforms': {
                'keywords': ['aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'jenkins'],
                'weight': 0.8
            },
            'ai_ml': {
                'keywords': ['tensorflow', 'pytorch', 'scikit-learn', 'pandas', 'numpy', 'opencv', 'huggingface'],
                'weight': 1.2
            },
            'mobile': {
                'keywords': ['react native', 'flutter', 'xamarin', 'ionic', 'cordova'],
                'weight': 0.9
            }
        }
    
    def _compile_experience_patterns(self):
        """Compile regex patterns for experience extraction"""
        return {
            'years': re.compile(r'(\d+)[\+\-\s]*(?:to\s+)?(\d+)?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:experience|exp)', re.IGNORECASE),
            'duration': re.compile(r'(\w+\s+\d{4})\s*[-–]\s*(\w+\s+\d{4}|\w+)', re.IGNORECASE),
            'current': re.compile(r'(\w+\s+\d{4})\s*[-–]\s*(?:present|current)', re.IGNORECASE)
        }
    
    def extract_text_with_ai(self, file_path: str, filename: str) -> Optional[str]:
        """Extract text using appropriate method based on file type"""
        try:
            if filename.lower().endswith('.pdf'):
                return self._extract_pdf_text(file_path)
            elif filename.lower().endswith('.docx'):
                return self._extract_docx_text(file_path)
            elif filename.lower().endswith(('.txt', '.md')):
                with open(file_path, 'r', encoding='utf-8') as f:
                    return f.read()
            else:
                raise ValueError("Unsupported file format")
        except Exception as e:
            logger.error(f"Text extraction failed: {e}")
            return None
    
    def _extract_pdf_text(self, pdf_path: str) -> str:
        """Extract text from PDF with layout preservation"""
        doc = fitz.open(pdf_path)
        text_blocks = []
        
        for page in doc:
            # Get text with formatting
            blocks = page.get_text("dict")["blocks"]
            for block in blocks:
                if "lines" in block:
                    for line in block["lines"]:
                        line_text = ""
                        for span in line["spans"]:
                            line_text += span["text"]
                        if line_text.strip():
                            text_blocks.append(line_text.strip())
        
        doc.close()
        return "\n".join(text_blocks)
    
    def _extract_docx_text(self, docx_path: str) -> str:
        """Extract text from DOCX with structure"""
        doc = Document(docx_path)
        paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
        return "\n".join(paragraphs)
    
    def ai_skill_extraction(self, text: str) -> Dict[str, any]:
        """AI-powered skill extraction using NER and semantic similarity"""
        extracted_skills = {
            'by_category': {},
            'confidence_scores': {},
            'semantic_matches': [],
            'total_count': 0
        }
        
        text_lower = text.lower()
        
        # Rule-based extraction with confidence scoring
        for category, data in self.skill_categories.items():
            found_skills = []
            confidence_scores = []
            
            for skill in data['keywords']:
                # Direct match
                if skill.lower() in text_lower:
                    found_skills.append(skill.title())
                    confidence_scores.append(0.9)
                    continue
                
                # Semantic similarity using sentence transformer
                if sentence_model:
                    skill_embedding = sentence_model.encode([skill])
                    text_sentences = text.split('.')
                    
                    for sentence in text_sentences[:10]:  # Limit to first 10 sentences
                        if len(sentence.strip()) > 20:
                            sentence_embedding = sentence_model.encode([sentence])
                            similarity = cosine_similarity(skill_embedding, sentence_embedding)[0][0]
                            
                            if similarity > 0.7:  # High similarity threshold
                                found_skills.append(skill.title())
                                confidence_scores.append(float(similarity))
                                break
            
            if found_skills:
                extracted_skills['by_category'][category] = found_skills
                extracted_skills['confidence_scores'][category] = confidence_scores
                extracted_skills['total_count'] += len(found_skills)
        
        # NER-based skill extraction
        if nlp:
            doc = nlp(text)
            tech_entities = []
            
            for ent in doc.ents:
                if ent.label_ in ['ORG', 'PRODUCT', 'WORK_OF_ART'] and len(ent.text) > 2:
                    # Check if entity might be a technology
                    entity_lower = ent.text.lower()
                    if any(tech_word in entity_lower for tech_word in ['js', 'py', 'sql', 'api', 'framework']):
                        tech_entities.append(ent.text)
            
            if tech_entities:
                extracted_skills['by_category']['detected_technologies'] = tech_entities
                extracted_skills['confidence_scores']['detected_technologies'] = [0.6] * len(tech_entities)
        
        # Create consolidated skill list
        all_skills = []
        for category_skills in extracted_skills['by_category'].values():
            all_skills.extend(category_skills)
        
        # Rank skills by frequency and confidence
        skill_rankings = self._rank_skills_by_importance(all_skills, text)
        
        return {
            'by_category': extracted_skills['by_category'],
            'all_skills': all_skills,
            'top_skills': skill_rankings[:8],
            'confidence_scores': extracted_skills['confidence_scores'],
            'total_skills_found': extracted_skills['total_count']
        }
    
    def _rank_skills_by_importance(self, skills: List[str], text: str) -> List[str]:
        """Rank skills by importance using TF-IDF and context analysis"""
        if not skills:
            return []
        
        # Count skill mentions in text
        skill_counts = {}
        text_lower = text.lower()
        
        for skill in skills:
            count = text_lower.count(skill.lower())
            # Bonus for skills in certain contexts
            context_bonus = 0
            if re.search(rf'\b{re.escape(skill.lower())}\b.*\b(expert|proficient|experienced|years)\b', text_lower):
                context_bonus += 2
            if re.search(rf'\b(lead|senior|architect)\b.*\b{re.escape(skill.lower())}\b', text_lower):
                context_bonus += 1
            
            skill_counts[skill] = count + context_bonus
        
        # Sort by count and return
        return sorted(skills, key=lambda x: skill_counts.get(x, 0), reverse=True)
    
    def ai_role_prediction(self, skills: Dict, text: str) -> Tuple[str, float]:
        """Predict job role using AI similarity matching"""
        if not sentence_model or not self.job_role_embeddings:
            return self._fallback_role_prediction(skills, text)
        
        # Create resume embedding
        resume_text = f"Skills: {', '.join(skills.get('all_skills', []))}. Content: {text[:1000]}"
        resume_embedding = sentence_model.encode([resume_text])
        
        # Calculate similarity with each role
        role_similarities = {}
        for role, role_embedding in self.job_role_embeddings.items():
            similarity = cosine_similarity(resume_embedding, [role_embedding])[0][0]
            role_similarities[role] = float(similarity)
        
        # Get best match
        best_role = max(role_similarities.items(), key=lambda x: x[1])
        return best_role[0], best_role[1]
    
    def _fallback_role_prediction(self, skills: Dict, text: str) -> Tuple[str, float]:
        """Fallback role prediction using keywords"""
        text_lower = text.lower()
        
        role_indicators = {
            'Frontend Developer': ['frontend', 'react', 'vue', 'angular', 'css', 'html', 'ui'],
            'Backend Developer': ['backend', 'api', 'server', 'database', 'django', 'flask'],
            'Full Stack Developer': ['fullstack', 'full stack', 'frontend', 'backend'],
            'Data Scientist': ['data science', 'machine learning', 'pandas', 'tensorflow', 'analytics'],
            'DevOps Engineer': ['devops', 'docker', 'kubernetes', 'aws', 'deployment', 'infrastructure'],
            'Mobile Developer': ['mobile', 'react native', 'flutter', 'ios', 'android', 'swift', 'kotlin']
        }
        
        role_scores = {}
        for role, indicators in role_indicators.items():
            score = sum(1 for indicator in indicators if indicator in text_lower)
            # Bonus for skills match
            role_skills = skills.get('all_skills', [])
            skill_matches = sum(1 for indicator in indicators if any(indicator in skill.lower() for skill in role_skills))
            role_scores[role] = score + skill_matches
        
        if role_scores:
            best_role = max(role_scores.items(), key=lambda x: x[1])
            confidence = min(best_role[1] / 10, 1.0)  # Normalize confidence
            return best_role[0], confidence
        
        return "Software Developer", 0.5
    
    def comprehensive_analysis(self, file_path: str, filename: str, user_id: str) -> Dict:
        """Main method for comprehensive AI-powered resume analysis"""
        try:
            # Extract text
            text = self.extract_text_with_ai(file_path, filename)
            if not text:
                return {"success": False, "error": "Could not extract text from file"}
            
            # Clean and preprocess text
            cleaned_text = self._clean_text(text)
            
            # AI-powered analysis
            logger.info("Starting AI skill extraction...")
            skills = self.ai_skill_extraction(cleaned_text)
            
            logger.info("Predicting job role with AI...")
            role, role_confidence = self.ai_role_prediction(skills, cleaned_text)
            
            logger.info("Analyzing experience level...")
            experience_analysis = self.ai_experience_analysis(cleaned_text)
            
            logger.info("Extracting projects with AI...")
            projects = self.ai_project_extraction(cleaned_text)
            
            logger.info("Extracting contact information...")
            contact_info = self._extract_contact_info(cleaned_text)
            
            # Create comprehensive analysis
            analysis_result = {
                "success": True,
                "filename": filename,
                "analysis": {
                    "role": role,
                    "role_confidence": role_confidence,
                    "level": experience_analysis['level'],
                    "level_confidence": experience_analysis['confidence'],
                    "skills": skills,
                    "experience_details": experience_analysis,
                    "projects": projects,
                    "contact_info": contact_info,
                    "text_length": len(cleaned_text),
                    "raw_text": cleaned_text[:2000],  # First 2000 chars for context
                    "user_id": user_id
                },
                "ai_insights": {
                    "total_skills_detected": skills['total_skills_found'],
                    "skill_categories_found": len(skills['by_category']),
                    "projects_extracted": len(projects),
                    "experience_indicators": len(experience_analysis['seniority_indicators']),
                    "leadership_signals": len(experience_analysis['leadership_signals']),
                    "analysis_confidence": (role_confidence + experience_analysis['confidence']) / 2
                },
                "metadata": {
                    "processed_at": datetime.now().isoformat(),
                    "file_size": os.path.getsize(file_path),
                    "analysis_version": "2.0-AI",
                    "ai_models_used": {
                        "nlp": nlp is not None,
                        "sentence_transformer": sentence_model is not None,
                        "sentiment_analysis": sentiment_analyzer is not None
                    }
                }
            }
            
            return analysis_result
            
        except Exception as e:
            logger.error(f"Comprehensive analysis failed: {e}")
            return {
                "success": False, 
                "error": f"AI analysis failed: {str(e)}",
                "fallback_available": True
            }
    
    def ai_experience_analysis(self, text: str) -> Dict[str, any]:
        """AI-powered experience level analysis"""
        experience_data = {
            'level': 'Mid',
            'confidence': 0.0,
            'years_mentioned': [],
            'seniority_indicators': [],
            'leadership_signals': []
        }
        
        # Extract years of experience
        for pattern_name, pattern in self.experience_patterns.items():
            matches = pattern.findall(text)
            for match in matches:
                if pattern_name == 'years':
                    if isinstance(match, tuple) and match[0]:
                        experience_data['years_mentioned'].append(int(match[0]))
        
        # Look for seniority indicators using NLP
        if nlp:
            doc = nlp(text)
            
            seniority_keywords = {
                'senior': ['senior', 'lead', 'principal', 'architect', 'manager'],
                'mid': ['developer', 'engineer', 'analyst', 'consultant'],
                'junior': ['junior', 'intern', 'associate', 'graduate', 'entry']
            }
            
            level_scores = {'senior': 0, 'mid': 0, 'junior': 0}
            
            for token in doc:
                token_lower = token.text.lower()
                for level, keywords in seniority_keywords.items():
                    if token_lower in keywords:
                        level_scores[level] += 1
                        experience_data['seniority_indicators'].append(token.text)
            
            # Check for leadership signals
            leadership_patterns = [
                'managed team', 'led team', 'mentored', 'supervised', 
                'coordinated', 'architected', 'designed system'
            ]
            
            for pattern in leadership_patterns:
                if pattern in text.lower():
                    experience_data['leadership_signals'].append(pattern)
                    level_scores['senior'] += 2
        
        # Determine experience level
        max_years = max(experience_data['years_mentioned']) if experience_data['years_mentioned'] else 0
        
        # Combine years and keyword analysis
        if max_years >= 7 or level_scores['senior'] > level_scores['mid']:
            experience_data['level'] = 'Senior'
            experience_data['confidence'] = min(0.8 + (max_years * 0.02), 1.0)
        elif max_years <= 2 and level_scores['junior'] > 0:
            experience_data['level'] = 'Junior'
            experience_data['confidence'] = 0.7
        else:
            experience_data['level'] = 'Mid'
            experience_data['confidence'] = 0.6
        
        return experience_data
    
    def ai_project_extraction(self, text: str) -> List[Dict]:
        """Extract and analyze projects using AI"""
        projects = []
        
        if not nlp:
            return self._simple_project_extraction(text)
        
        doc = nlp(text)
        
        # Find project-related sentences
        project_sentences = []
        project_keywords = ['project', 'built', 'developed', 'created', 'designed', 'implemented', 'application', 'system']
        
        for sent in doc.sents:
            if any(keyword in sent.text.lower() for keyword in project_keywords):
                project_sentences.append(sent)
        
        # Analyze each project sentence
        for sent in project_sentences[:5]:  # Limit to 5 projects
            # Extract entities
            entities = [(ent.text, ent.label_) for ent in sent.ents]
            
            # Sentiment analysis
            if sentiment_analyzer:
                sentiment_scores = sentiment_analyzer.polarity_scores(sent.text)
                sentiment = 'positive' if sentiment_scores['pos'] > 0.1 else 'neutral'
            else:
                sentiment = 'neutral'
            
            # Extract technologies mentioned
            tech_mentioned = []
            for category, data in self.skill_categories.items():
                for skill in data['keywords']:
                    if skill.lower() in sent.text.lower():
                        tech_mentioned.append(skill)
            
            project_info = {
                'description': sent.text.strip(),
                'entities': entities,
                'technologies': tech_mentioned,
                'sentiment': sentiment,
                'length': len(sent.text.split()),
                'complexity_score': self._calculate_project_complexity(sent.text)
            }
            
            projects.append(project_info)
        
        # Sort by complexity and sentiment
        projects.sort(key=lambda x: (x['complexity_score'], len(x['technologies'])), reverse=True)
        
        return projects
    
    def _simple_project_extraction(self, text: str) -> List[Dict]:
        """Fallback project extraction"""
        sentences = text.split('.')
        projects = []
        
        project_keywords = ['project', 'built', 'developed', 'created', 'application']
        
        for sentence in sentences:
            if any(keyword in sentence.lower() for keyword in project_keywords):
                projects.append({
                    'description': sentence.strip(),
                    'entities': [],
                    'technologies': [],
                    'sentiment': 'neutral',
                    'complexity_score': len(sentence.split())
                })
        
        return projects[:3]
    
    def _calculate_project_complexity(self, text: str) -> float:
        """Calculate project complexity score"""
        complexity_indicators = [
            'scalable', 'distributed', 'microservices', 'architecture', 'optimization',
            'performance', 'security', 'integration', 'api', 'database', 'machine learning'
        ]
        
        score = 0
        text_lower = text.lower()
        
        for indicator in complexity_indicators:
            if indicator in text_lower:
                score += 1
        
        # Normalize by text length
        return score / max(len(text.split()) / 10, 1)
    
    def _clean_text(self, text: str) -> str:
        """Clean and normalize text"""
        # Remove extra whitespace and special characters
        text = re.sub(r'\s+', ' ', text)
        text = re.sub(r'[^\w\s\-\.\@\(\)]', ' ', text)
        return text.strip()
    
    def _extract_contact_info(self, text: str) -> Dict:
        """Extract contact information using regex"""
        email_pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
        phone_pattern = r'(\+\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}'
        
        emails = re.findall(email_pattern, text)
        phones = re.findall(phone_pattern, text)
        
        return {
            'emails': emails,
            'phones': [phone[0] + phone[1] if isinstance(phone, tuple) else phone for phone in phones]
        }

# Initialize AI analyzer
ai_analyzer = AIResumeAnalyzer()

@app.route('/', methods=['GET'])
def health_check():
    return jsonify({
        "status": "healthy",
        "service": "AI-Powered Resume Analysis API",
        "version": "2.0",
        "ai_models": {
            "spacy_nlp": nlp is not None,
            "sentence_transformer": sentence_model is not None,
            "sentiment_analyzer": sentiment_analyzer is not None,
            "openai_available": bool(openai.api_key)
        }
    })

@app.route('/analyze-resume', methods=['POST'])
def analyze_resume():
    try:
        # Check if file is in request
        if 'file' not in request.files:
            return jsonify({"error": "No file uploaded"}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        
        # Get additional parameters
        user_id = request.form.get('userId', 'anonymous')
        
        logger.info(f"Starting AI-powered resume analysis for user: {user_id}")
        
        # Save uploaded file temporarily
        with tempfile.NamedTemporaryFile(delete=False, suffix=os.path.splitext(file.filename)[1]) as temp_file:
            file.save(temp_file.name)
            temp_file_path = temp_file.name
        
        try:
            # Perform comprehensive AI analysis
            result = ai_analyzer.comprehensive_analysis(temp_file_path, file.filename, user_id)
            
            if result['success']:
                logger.info(f"AI analysis completed successfully for user: {user_id}")
                logger.info(f"Role predicted: {result['analysis']['role']} (confidence: {result['analysis']['role_confidence']:.2f})")
                logger.info(f"Skills found: {result['ai_insights']['total_skills_detected']}")
                logger.info(f"Projects extracted: {result['ai_insights']['projects_extracted']}")
            
            return jsonify(result)
            
        finally:
            # Clean up temporary file
            if os.path.exists(temp_file_path):
                os.unlink(temp_file_path)
                
    except Exception as e:
        logger.error(f"Error in AI analyze_resume endpoint: {e}")
        return jsonify({"error": "AI analysis service error", "details": str(e)}), 500

@app.route('/generate-ai-feedback', methods=['POST'])
@app.route('/generate-feedback', methods=['POST'])
def generate_ai_feedback():
    """Generate comprehensive AI feedback using advanced analysis"""
    try:
        data = request.get_json()
        
        if not data or 'transcript' not in data:
            return jsonify({"error": "Interview transcript required"}), 400
        
        transcript = data['transcript']
        user_id = data.get('userId', 'anonymous')
        resume_analysis = data.get('resumeAnalysis', {})
        
        if not transcript:
            return jsonify({"error": "Empty transcript provided"}), 400
        
        logger.info(f"Generating AI feedback for user: {user_id}")
        
        # Initialize AI feedback analyzer
        feedback_analyzer = AIFeedbackAnalyzer(resume_analysis, sentence_model, sentiment_analyzer)
        
        # Generate comprehensive AI feedback (FIXED - removed await)
        feedback = feedback_analyzer.generate_comprehensive_feedback(transcript, user_id)
        
        logger.info(f"AI feedback generated successfully for user: {user_id}")
        logger.info(f"Overall score: {feedback['overallScore']}")
        
        return jsonify(feedback)
        
    except Exception as e:
        logger.error(f"Error generating AI feedback: {e}")
        return jsonify({
            "error": "AI feedback generation failed", 
            "details": str(e),
            "fallback": "Please try again or contact support"
        }), 500

class AIFeedbackAnalyzer:
    """Advanced AI-powered interview feedback analyzer"""
    
    def __init__(self, resume_analysis: Dict, sentence_model, sentiment_analyzer):
        self.resume_analysis = resume_analysis or {}
        self.sentence_model = sentence_model
        self.sentiment_analyzer = sentiment_analyzer
        self.role = self.resume_analysis.get('role', 'Software Developer')
        self.level = self.resume_analysis.get('level', 'Mid')
        self.skills = self.resume_analysis.get('skills', {}).get('top_skills', [])
    
    def generate_comprehensive_feedback(self, transcript: List[Dict], user_id: str) -> Dict:
        """Generate comprehensive feedback using AI analysis (FIXED - removed async)"""
        
        # Extract Q&A pairs
        qa_pairs = self._extract_qa_pairs(transcript)
        
        if not qa_pairs:
            return self._generate_fallback_feedback()
        
        # Analyze each Q&A pair with AI (FIXED - removed await)
        feedback_items = []
        for qa in qa_pairs:
            item_feedback = self._analyze_qa_with_ai(qa)
            feedback_items.append(item_feedback)
        
        # Generate overall analysis
        overall_analysis = self._generate_ai_overall_analysis(feedback_items)
        
        # Calculate final score
        overall_score = self._calculate_weighted_score(feedback_items)
        
        return {
            "overallScore": overall_score,
            "strengths": overall_analysis['strengths'],
            "weaknesses": overall_analysis['weaknesses'],
            "feedbackItems": feedback_items,
            "recommendations": overall_analysis['recommendations'],
            "nextSteps": overall_analysis['next_steps'],
            "aiInsights": {
                "total_questions_analyzed": len(feedback_items),
                "average_response_length": sum(len(item['userAnswer'].split()) for item in feedback_items) / len(feedback_items) if feedback_items else 0,
                "technical_questions": len([item for item in feedback_items if item['category'] == 'technical']),
                "behavioral_questions": len([item for item in feedback_items if item['category'] == 'behavioral']),
                "confidence_level": overall_analysis.get('confidence', 0.8)
            }
        }
    
    def _analyze_qa_with_ai(self, qa: Dict) -> Dict:
        """Analyze individual Q&A using AI (FIXED - removed async)"""
        question = qa['question']
        answer = qa['answer']
        
        # Semantic analysis using sentence transformer (FIXED - removed await)
        semantic_score = self._calculate_semantic_relevance(question, answer)
        
        # Sentiment analysis
        sentiment_analysis = self._analyze_answer_sentiment(answer)
        
        # Technical depth analysis
        technical_analysis = self._analyze_technical_depth(answer, question)
        
        # Structure analysis
        structure_analysis = self._analyze_answer_structure(answer, question)
        
        # Generate AI-powered score
        ai_score = self._calculate_ai_score({
            'semantic': semantic_score,
            'sentiment': sentiment_analysis,
            'technical': technical_analysis,
            'structure': structure_analysis,
            'answer_length': len(answer.split())
        })
        
        # Generate specific improvements using AI (FIXED - removed await)
        improvements = self._generate_ai_improvements(question, answer, ai_score)
        
        # Generate ideal answer (FIXED - removed await)
        ideal_answer = self._generate_ideal_answer_ai(question, answer)
        
        return {
            "question": question,
            "userAnswer": answer,
            "suggestedAnswer": ideal_answer,
            "score": ai_score,
            "improvements": improvements,
            "category": self._categorize_question_ai(question),
            "aiAnalysis": {
                "semantic_relevance": semantic_score,
                "sentiment_score": sentiment_analysis['compound'] if isinstance(sentiment_analysis, dict) else 0.0,
                "technical_depth": technical_analysis['score'] if isinstance(technical_analysis, dict) else 0.5,
                "structure_quality": structure_analysis['score'] if isinstance(structure_analysis, dict) else 0.5,
                "confidence": min(semantic_score + 0.2, 1.0) if semantic_score else 0.6
            }
        }
    
    def _calculate_semantic_relevance(self, question: str, answer: str) -> float:
        """Calculate semantic relevance using sentence transformers (FIXED - removed async)"""
        if not self.sentence_model:
            return 0.6  # Fallback score
        
        try:
            question_embedding = self.sentence_model.encode([question])
            answer_embedding = self.sentence_model.encode([answer])
            
            similarity = cosine_similarity(question_embedding, answer_embedding)[0][0]
            return float(similarity)
        except:
            return 0.6
    
    def _analyze_answer_sentiment(self, answer: str) -> Dict:
        """Analyze sentiment of the answer"""
        if not self.sentiment_analyzer:
            return {'compound': 0.0, 'positive': 0.5}
        
        scores = self.sentiment_analyzer.polarity_scores(answer)
        return scores
    
    def _analyze_technical_depth(self, answer: str, question: str) -> Dict:
        """Analyze technical depth of the answer"""
        technical_indicators = [
            'implementation', 'algorithm', 'optimization', 'scalability', 
            'performance', 'architecture', 'design pattern', 'database',
            'api', 'framework', 'library', 'security', 'testing'
        ]
        
        answer_lower = answer.lower()
        question_lower = question.lower()
        
        # Count technical terms
        tech_count = sum(1 for term in technical_indicators if term in answer_lower)
        
        # Check if question is technical
        is_technical_question = any(term in question_lower for term in technical_indicators)
        
        # Score based on technical depth
        if is_technical_question:
            score = min(tech_count / 5, 1.0)  # Normalize to 0-1
        else:
            score = min(tech_count / 2, 0.8)  # Lower expectation for non-technical
        
        return {
            'score': score,
            'technical_terms_used': tech_count,
            'is_technical_question': is_technical_question
        }
    
    def _analyze_answer_structure(self, answer: str, question: str) -> Dict:
        """Analyze the structure and organization of the answer"""
        sentences = [s.strip() for s in answer.split('.') if s.strip()]
        words = answer.split()
        
        # Check for STAR method in behavioral questions
        star_indicators = {
            'situation': ['situation', 'context', 'background', 'project', 'team'],
            'task': ['task', 'responsibility', 'goal', 'objective', 'needed'],
            'action': ['did', 'implemented', 'created', 'developed', 'approached', 'decided'],
            'result': ['result', 'outcome', 'achieved', 'learned', 'improved', 'successful']
        }
        
        star_score = 0
        if self._is_behavioral_question(question):
            for category, indicators in star_indicators.items():
                if any(indicator in answer.lower() for indicator in indicators):
                    star_score += 0.25
        
        # General structure indicators
        structure_indicators = [
            'first', 'second', 'then', 'next', 'finally', 'additionally',
            'however', 'therefore', 'because', 'as a result'
        ]
        
        structure_words = sum(1 for word in structure_indicators if word in answer.lower())
        
        # Calculate structure score
        base_score = 0.3
        if len(sentences) >= 3:
            base_score += 0.2
        if len(words) >= 50:
            base_score += 0.2
        if structure_words > 0:
            base_score += 0.15
        if star_score > 0:
            base_score += star_score * 0.3
        
        return {
            'score': min(base_score, 1.0),
            'sentence_count': len(sentences),
            'structure_words': structure_words,
            'star_compliance': star_score
        }
    
    def _is_behavioral_question(self, question: str) -> bool:
        """Check if question is behavioral"""
        behavioral_indicators = [
            'tell me about a time', 'describe a situation', 'give me an example',
            'how did you handle', 'what would you do', 'challenge', 'conflict',
            'difficult', 'team', 'leadership', 'failure', 'mistake'
        ]
        return any(indicator in question.lower() for indicator in behavioral_indicators)
    
    def _calculate_ai_score(self, analysis: Dict) -> int:
        """Calculate overall AI score for the answer"""
        weights = {
            'semantic': 0.3,
            'technical': 0.25,
            'structure': 0.2,
            'sentiment': 0.1,
            'length': 0.15
        }
        
        # Safely extract scores with fallbacks
        semantic_score = analysis.get('semantic', 0.6)
        technical_score = analysis.get('technical', {}).get('score', 0.5) if isinstance(analysis.get('technical'), dict) else 0.5
        structure_score = analysis.get('structure', {}).get('score', 0.5) if isinstance(analysis.get('structure'), dict) else 0.5
        sentiment_score = analysis.get('sentiment', {}).get('compound', 0.0) if isinstance(analysis.get('sentiment'), dict) else 0.0
        length_score = min(analysis.get('answer_length', 50) / 100, 1.0)
        
        scores = {
            'semantic': semantic_score,
            'technical': technical_score,
            'structure': structure_score,
            'sentiment': max(0, sentiment_score + 1) / 2,  # Normalize -1,1 to 0,1
            'length': length_score
        }
        
        weighted_score = sum(scores[key] * weights[key] for key in weights.keys())
        return int(weighted_score * 100)
    
    def _generate_ai_improvements(self, question: str, answer: str, score: int) -> List[str]:
        """Generate AI-powered improvement suggestions (FIXED - removed async)"""
        improvements = []
        
        # Length-based improvements
        word_count = len(answer.split())
        if word_count < 30:
            improvements.append("Provide more detailed explanations with specific examples")
        
        # Question-specific improvements
        if self._is_behavioral_question(question):
            if 'situation' not in answer.lower():
                improvements.append("Start by clearly describing the situation or context")
            if not any(word in answer.lower() for word in ['result', 'outcome', 'learned']):
                improvements.append("Conclude with the results and what you learned")
        
        # Technical improvements
        if any(word in question.lower() for word in ['technical', 'implement', 'design', 'system']):
            if not any(word in answer.lower() for word in ['implementation', 'approach', 'solution']):
                improvements.append("Explain your technical approach and implementation details")
        
        # Score-based improvements
        if score < 60:
            improvements.append("Consider using the STAR method (Situation, Task, Action, Result)")
            improvements.append("Include specific metrics or outcomes when possible")
        elif score < 80:
            improvements.append("Add more concrete examples from your professional experience")
        
        return improvements[:3]
    
    def _generate_ideal_answer_ai(self, question: str, answer: str) -> str:
        """Generate ideal answer using AI analysis (FIXED - removed async)"""
        
        if self._is_behavioral_question(question):
            return f"A strong answer would follow the STAR method: Start with the Situation (context and background), describe the Task (what needed to be done), explain your Actions (specific steps you took), and share the Results (outcomes and lessons learned). Include specific examples from your experience in {self.role} and mention relevant technologies like {', '.join(self.skills[:2]) if self.skills else 'your key skills'}."
        
        elif any(word in question.lower() for word in ['technical', 'how', 'implement']):
            return f"A comprehensive technical answer should: explain your understanding of the concept, describe your implementation approach, mention specific tools and technologies you'd use (such as {', '.join(self.skills[:3]) if self.skills else 'relevant technologies'}), discuss potential challenges and solutions, and include examples from your {self.level.lower()}-level experience."
        
        else:
            return f"A well-structured answer should: directly address the question, provide specific examples from your experience as a {self.level} {self.role}, explain your thought process and reasoning, and conclude with outcomes or lessons learned. Consider mentioning relevant technologies and methodologies you've used."
    
    def _categorize_question_ai(self, question: str) -> str:
        """AI-powered question categorization"""
        question_lower = question.lower()
        
        # Technical indicators
        technical_keywords = [
            'implement', 'design', 'system', 'algorithm', 'code', 'technical',
            'architecture', 'database', 'api', 'performance', 'optimization'
        ]
        
        # Behavioral indicators
        behavioral_keywords = [
            'time when', 'situation', 'example', 'challenge', 'team', 'conflict',
            'difficult', 'leadership', 'failure', 'mistake', 'tell me about'
        ]
        
        technical_score = sum(1 for word in technical_keywords if word in question_lower)
        behavioral_score = sum(1 for word in behavioral_keywords if word in question_lower)
        
        if technical_score > behavioral_score:
            return "technical"
        elif behavioral_score > 0:
            return "behavioral"
        else:
            return "communication"
    
    def _extract_qa_pairs(self, messages: List[Dict]) -> List[Dict]:
        """Extract question-answer pairs from transcript"""
        qa_pairs = []
        current_question = ""
        current_answer = ""
        
        for message in messages:
            if message['role'] == 'assistant':
                # If we have a previous Q&A pair, save it
                if current_question and current_answer:
                    qa_pairs.append({
                        'question': current_question,
                        'answer': current_answer
                    })
                    current_answer = ""
                current_question = message['content']
            elif message['role'] == 'user':
                current_answer = message['content']
        
        # Add the last Q&A pair if exists
        if current_question and current_answer:
            qa_pairs.append({
                'question': current_question,
                'answer': current_answer
            })
        
        return qa_pairs
    
    def _generate_ai_overall_analysis(self, feedback_items: List[Dict]) -> Dict:
        """Generate overall analysis using AI insights"""
        
        if not feedback_items:
            return {
                'strengths': ["Participated in interview"],
                'weaknesses': ["No feedback items to analyze"],
                'recommendations': ["Complete a full interview"],
                'next_steps': ["Try again with longer responses"],
                'confidence': 0.3
            }
        
        # Calculate category performance
        scores_by_category = {}
        for item in feedback_items:
            category = item['category']
            if category not in scores_by_category:
                scores_by_category[category] = []
            scores_by_category[category].append(item['score'])
        
        avg_scores = {cat: sum(scores)/len(scores) for cat, scores in scores_by_category.items()}
        
        # Generate strengths
        strengths = []
        if avg_scores.get('technical', 0) >= 80:
            strengths.append("Strong technical knowledge and problem-solving skills")
        if avg_scores.get('behavioral', 0) >= 75:
            strengths.append("Good use of examples and structured responses")
        if avg_scores.get('communication', 0) >= 75:
            strengths.append("Clear communication and articulation")
        
        # Add AI-specific strengths
        semantic_scores = [item.get('aiAnalysis', {}).get('semantic_relevance', 0) for item in feedback_items]
        avg_semantic = sum(semantic_scores) / len(semantic_scores) if semantic_scores else 0
        
        if avg_semantic >= 0.7:
            strengths.append("Answers were highly relevant to questions asked")
        
        if not strengths:
            strengths = ["Actively participated in the interview", "Demonstrated willingness to engage"]
        
        # Generate weaknesses
        weaknesses = []
        if avg_scores.get('technical', 100) < 60:
            weaknesses.append("Technical responses need more depth and specific examples")
        if avg_scores.get('behavioral', 100) < 60:
            weaknesses.append("Behavioral responses would benefit from better structure (STAR method)")
        
        avg_length = sum(len(item['userAnswer'].split()) for item in feedback_items) / len(feedback_items)
        if avg_length < 30:
            weaknesses.append("Responses were too brief and lacked detail")
        
        if not weaknesses:
            weaknesses = ["Could include more quantifiable results", "Consider adding more specific examples"]
        
        # Generate AI-powered recommendations
        recommendations = self._generate_ai_recommendations(avg_scores, feedback_items)
        
        # Generate next steps
        next_steps = [
            f"Practice explaining {self.role.lower()} concepts with specific examples",
            "Use the STAR method for behavioral questions",
            f"Research advanced topics in {', '.join(self.skills[:2]) if self.skills else 'your field'}",
            "Practice articulating technical decisions and trade-offs"
        ]
        
        return {
            'strengths': strengths[:4],
            'weaknesses': weaknesses[:3],
            'recommendations': recommendations[:4],
            'next_steps': next_steps[:4],
            'confidence': min(avg_semantic + 0.2, 1.0) if avg_semantic else 0.6
        }
    
    def _generate_ai_recommendations(self, avg_scores: Dict, feedback_items: List[Dict]) -> List[str]:
        """Generate AI-powered recommendations"""
        recommendations = []
        
        # Level-specific recommendations
        if self.level == "Senior":
            recommendations.append("Emphasize leadership experience and architectural decisions")
            recommendations.append("Share examples of mentoring and technical guidance")
        elif self.level == "Junior":
            recommendations.append("Focus on learning experiences and growth mindset")
            recommendations.append("Highlight personal projects and continuous learning")
        else:
            recommendations.append("Balance technical depth with practical application")
            recommendations.append("Demonstrate progression in responsibilities")
        
        # Role-specific recommendations
        if 'Frontend' in self.role:
            recommendations.append("Discuss user experience considerations and responsive design")
        elif 'Backend' in self.role:
            recommendations.append("Focus on system design and scalability considerations")
        elif 'Full Stack' in self.role:
            recommendations.append("Show understanding of entire development lifecycle")
        
        # Performance-based recommendations
        overall_avg = sum(avg_scores.values()) / len(avg_scores) if avg_scores else 60
        
        if overall_avg < 70:
            recommendations.append("Practice mock interviews with technical and behavioral questions")
            recommendations.append("Prepare 3-5 detailed STAR method examples")
        
        return recommendations
    
    def _calculate_weighted_score(self, feedback_items: List[Dict]) -> int:
        """Calculate weighted overall score"""
        if not feedback_items:
            return 60
        
        total_score = 0
        total_weight = 0
        
        for item in feedback_items:
            # Weight technical questions more for technical roles
            weight = 1.0
            if item['category'] == 'technical' and 'Developer' in self.role:
                weight = 1.3
            elif item['category'] == 'behavioral' and self.level == 'Senior':
                weight = 1.2
            
            total_score += item['score'] * weight
            total_weight += weight
        
        return int(total_score / total_weight)
    
    def _generate_fallback_feedback(self) -> Dict:
        """Generate fallback feedback when transcript analysis fails"""
        return {
            "overallScore": 65,
            "strengths": ["Participated in the interview", "Engaged with questions"],
            "weaknesses": ["Could not analyze responses in detail"],
            "feedbackItems": [{
                "question": "Interview Analysis",
                "userAnswer": "Unable to process interview transcript",
                "suggestedAnswer": "Please ensure clear audio and complete responses",
                "score": 65,
                "improvements": ["Try the interview again with better audio quality"],
                "category": "technical",
                "aiAnalysis": {
                    "semantic_relevance": 0.5,
                    "sentiment_score": 0.0,
                    "technical_depth": 0.4,
                    "structure_quality": 0.4,
                    "confidence": 0.3
                }
            }],
            "recommendations": ["Retry the interview", "Ensure clear communication"],
            "nextSteps": ["Practice speaking clearly", "Prepare structured responses"],
            "aiInsights": {
                "total_questions_analyzed": 0,
                "average_response_length": 0,
                "technical_questions": 0,
                "behavioral_questions": 0,
                "confidence_level": 0.3
            }
        }

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    debug = os.environ.get('DEBUG', 'False').lower() == 'true'
    
    logger.info("Starting AI-Powered Resume Analysis Server...")
    logger.info(f"AI Models Status:")
    logger.info(f"  - spaCy NLP: {'✓' if nlp else '✗'}")
    logger.info(f"  - Sentence Transformer: {'✓' if sentence_model else '✗'}")
    logger.info(f"  - Sentiment Analysis: {'✓' if sentiment_analyzer else '✗'}")
    logger.info(f"  - OpenAI API: {'✓' if openai.api_key else '✗'}")
    
    app.run(host='0.0.0.0', port=port, debug=debug)