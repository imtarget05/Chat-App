import { MessageSquare } from "lucide-react";

const NoChatSelected = () => {
  return (
    <div className="w-full flex flex-1 flex-col items-center justify-center p-16 bg-gradient-to-br from-gray-50 to-white">
      <div className="max-w-md text-center space-y-6">
        <div className="flex justify-center gap-4 mb-4">
          <div className="relative">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center animate-pulse">
              <MessageSquare className="w-10 h-10 text-blue-500" />
            </div>
          </div>
        </div>

        <h2 className="text-2xl font-bold text-gray-800">Welcome to Chatty!</h2>
        <p className="text-gray-500 text-sm leading-relaxed">
          Select a conversation from the sidebar to start chatting with your friends
        </p>
      </div>
    </div>
  );
};

export default NoChatSelected;