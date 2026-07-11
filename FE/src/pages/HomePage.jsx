import { useChatStore } from "../store/useChatStore";

import Sidebar from "../components/Sidebar";
import NoChatSelected from "../components/NoChatSelected";
import ChatContainer from "../components/ChatContainer";

const HomePage = () => {
  const { selectedUser } = useChatStore();

  return (
    <div className="h-screen bg-gray-100">
      <div className="flex items-center justify-center pt-20 px-4">
        <div className="bg-white rounded-2xl shadow-lg shadow-gray-200/50 w-full max-w-6xl h-[calc(100vh-8rem)] overflow-hidden border border-gray-200">
          <div className="flex h-full">
            <Sidebar />
            {!selectedUser ? <NoChatSelected /> : <ChatContainer />}
          </div>
        </div>
      </div>
    </div>
  );
};
export default HomePage;