// ✅第一行！！dotenv必须放在全部import最前面，ESM import会提升
import "dotenv/config";
import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";

class TravelService {
  constructor() {
    this.initLLM();
  }
  initLLM() {
    const apiKey = process.env.API_KEY;
    const baseURL = process.env.BASE_URL;
    const model = process.env.MODEL;

    // 增加环境变量校验，启动立刻发现key为空
    if (!apiKey || !baseURL || !model) {
      throw new Error("环境变量API_KEY / BASE_URL / MODEL 缺失，请检查.env");
    }

    this.llm = new ChatOpenAI({
      configuration: {
        baseURL,
      },
      apiKey,
      model,
      temperature: 0.5,
      streaming: true, // 🚨调试阶段关闭流式，调通再打开true
      timeout: 20000, // 🚨必须加上超时，20秒不返回直接抛错，防止express接口卡死
    });
  }

  async recommend(city, budget, days) {
    // ✅把参数校验挪进try内部，throw会被catch捕获
    try {
      if (budget <= 100 || days <= 1 || days > 30) {
        throw new Error("预算不能低于100元，且旅游天数必须在1-30天之间");
      }
      const messages = this.buildTravelPrompt(city, budget, days);
      console.log(
        "messages[0] instanceof HumanMessage：",
        messages[0] instanceof HumanMessage,
      );

      const response = await this.llm.invoke(messages);
      const fullResponse = response.content;
      const json = this.extractJsonFromLLMOutput(fullResponse);
      console.log(json);
      // ✅成功场景必须return！你原来成功没有返回，接口拿到undefined
      return {
        success: true,
        data: json,
      };
    } catch (error) {
      console.error("大模型调用异常：", error);
      return {
        success: false,
        message: error.message,
      };
    }
  }

  /**
   * 提取大模型输出里面的JSON字符串
   * @param {string} rawContent 大模型原始content
   * @returns {object|null} 解析成功返回对象，失败返回null
   */
  extractJsonFromLLMOutput(rawContent) {
    if (!rawContent) return null;

    let str = rawContent.trim();

    // 1. 去掉markdown ```json ... ``` 代码块标记
    str = str.replace(/^```json\s*/i, "");
    str = str.replace(/```\s*$/i, "");

    // 2. 找到第一个 { 和最后一个 }，截取真正json片段（最关键！过滤前后说明文字）
    const startIndex = str.indexOf("{");
    const endIndex = str.lastIndexOf("}");
    if (startIndex === -1 || endIndex === -1) {
      return null;
    }
    str = str.slice(startIndex, endIndex + 1);

    try {
      const data = JSON.parse(str);
      return data;
    } catch (e) {
      console.error("JSON解析失败，待解析文本：", str);
      console.error("parse错误：", e.message);
      return null;
    }
  }

  buildTravelPrompt(city, budget, days) {
    const template =
      "你是一个专业的旅游规划师，擅长根据用户的需求生成详细的旅行行程。\n\n" +
      "请根据以下信息为用户生成一份详细的旅游规划：\n" +
      "- 目的地城市：" +
      city +
      "\n" +
      "- 预算：" +
      budget +
      "元\n" +
      "- 旅行天数：" +
      days +
      "天\n\n" +
      "要求：\n" +
      "1. 每天的行程安排（上午、下午、晚上）\n" +
      "2. 每个景点的详细介绍\n" +
      "3. 交通建议\n" +
      "4. 预算分配明细\n" +
      "5. 注意事项\n\n" +
      "请以JSON格式输出，结构如下：\n" +
      "{\n" +
      '  "success": true,\n' +
      '  "city": "城市名",\n' +
      '  "days": 天数,\n' +
      '  "totalBudget": 总预算,\n' +
      '  "dailyItinerary": [\n' +
      "    {\n" +
      '      "day": 1,\n' +
      '      "date": "第1天",\n' +
      '      "morning": {\n' +
      '        "spot": "景点名称",\n' +
      '        "duration": "游览时长",\n' +
      '        "ticket": "门票价格",\n' +
      '        "transportation": "交通方式",\n' +
      '        "description": "景点介绍"\n' +
      "      },\n" +
      '      "afternoon": {\n' +
      '        "spot": "景点名称",\n' +
      '        "duration": "游览时长",\n' +
      '        "ticket": "门票价格",\n' +
      '        "transportation": "交通方式",\n' +
      '        "description": "景点介绍"\n' +
      "      },\n" +
      '      "evening": {\n' +
      '        "spot": "活动名称",\n' +
      '        "duration": "活动时长",\n' +
      '        "ticket": "费用",\n' +
      '        "transportation": "交通方式",\n' +
      '        "description": "活动介绍"\n' +
      "      }\n" +
      "    }\n" +
      "  ],\n" +
      '  "budgetBreakdown": {\n' +
      '    "accommodation": 住宿费用,\n' +
      '    "food": 餐饮费用,\n' +
      '    "transportation": 交通费用,\n' +
      '    "tickets": 门票费用,\n' +
      '    "other": 其他费用\n' +
      "  },\n" +
      '  "tips": ["提示1", "提示2", "提示3"],\n' +
      '  "warnings": ["注意事项1", "注意事项2"]\n' +
      "}\n\n" +
      "请确保JSON格式正确，可以被解析。";
    return [new HumanMessage(template)];
  }

  async chat(message, streamCallback) {
    // 组装参数
    const messages = [
      new SystemMessage(
        "你是一个友好的旅游助手，请用中文回答用户关于旅游的问题",
      ),
      new HumanMessage(message),
    ];
    // 调用大模型
    try {
      const stream = await this.llm.stream(messages);
      
      let fullResponse = "";
      // 处理流
      for await (const chunk of stream) {
        const content = chunk.content || "";
        if (content.trim() === "") continue;
        fullResponse += content;
        if (streamCallback) streamCallback(content);
      }
      return fullResponse;
    } catch (error) {
      console.error("大模型调用异常：", error);
      return {
        success: false,
        message: error.message,
      };
    }
  }
}
export default new TravelService();
