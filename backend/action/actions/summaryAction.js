const aiService = require('../../services/aiService');

/**
 * Summary Action - Uses AI to summarize RAG documents or user provide text
 */
module.exports = async (userContext) => {
  try {
    // 1. Get the last AI response from context history (which likely contains the RAG data)
    const history = userContext.history || [];
    const lastAIReply = history.filter(h => h.role === 'assistant').pop();
    
    if (!lastAIReply || lastAIReply.content.length < 50) {
      return {
        success: false,
        message: "Özetleyebileceğim kapsamlı bir bilgi bulamadım. Lütfen önce bir soru sorun veya özetlememi istediğiniz metni bana gönderin."
      };
    }

    const summaryPrompt = `Aşağıdaki metni kurumsal bir dille, en fazla 5 madde kullanarak profesyonelce özetle:\n\nMETİN:\n${lastAIReply.content}\n\nÖZET:`;
    
    const summary = await aiService.askLLM(summaryPrompt);

    return {
      success: true,
      message: `İşte en son paylaştığım bilginin kurumsal özeti:\n\n${summary}`
    };
  } catch (err) {
    console.error("[ACTION] Summary Error:", err.message);
    return { success: false, message: "Özetleme işlemi sırasında bir hata oluştu." };
  }
};
