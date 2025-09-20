import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@heroui/button';
import { Input } from '@heroui/input';
import {  User, Users, Search, Plus } from 'lucide-react';
import { ConversationList } from './ConversationList';
import { CreateGroupModal } from './CreateGroupModal';
import { SearchModal } from './SearchModal';
import { useAuth } from '@/contexts/AuthContext';
import {  Dropdown,  DropdownTrigger,  DropdownMenu,  DropdownSection,  DropdownItem} from "@heroui/dropdown";

type TabType = 'direct' | 'groups' | 'contacts';

interface ChatSidebarProps {
  onChatSelect: (chatId: string | null) => void;
}



export const ChatSidebar: React.FC<ChatSidebarProps> = ({ onChatSelect }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('direct');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);

  const tabs = [
    { id: 'direct' as TabType, label: 'DIRECT', icon: Users },
    { id: 'groups' as TabType, label: 'GROUPS', icon: Users },
    // { id: 'contacts' as TabType, label: 'CONTACTS', icon: User },
  ];

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
  };

  const handleCreateGroup = () => {
    // setShowCreateGroup(true);
  };

  return (
    <div className="h-full flex flex-col ">
    
      <div className="p-6  border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
            Chats
          </h2>
       
          <Dropdown>
      <DropdownTrigger>
      <Button
            isIconOnly
            size="sm"
            className="bg-purple-500 hover:bg-purple-600 text-white rounded-full"
            onPress={handleCreateGroup}
          >
           <Plus className="w-4 h-4" />
            
          </Button>
      </DropdownTrigger>
      <DropdownMenu aria-label="Action event example" onAction={(key) =>{
      if(key=="Direact"){
        setShowSearchModal(true)
      }
      else{
        setShowCreateGroup(true)
      }
      } }>
        <DropdownItem key="Direact">New Direct</DropdownItem>
        <DropdownItem key="Group">New Group</DropdownItem>
        
      </DropdownMenu>
    </Dropdown>
        </div>

        {/* Search */}
        <div >
         
          <Input
          isClearable
          startContent={<Search />}
            placeholder="Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setShowSearchModal(true)}
            variant="bordered"
            classNames={{
              input: "text-sm",
              inputWrapper: "border-gray-300 dark:border-gray-600",
            }}
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="px-6 py-4  border-gray-200 dark:border-gray-700">
        <div className="flex space-x-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            
            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`flex-1 flex items-center justify-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors shadow-md ${
                  isActive
                    ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {/* {tab.id === 'groups' && (
                  // <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
                )} */}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            <ConversationList
              type={activeTab}
              searchQuery={searchQuery}
              onChatSelect={onChatSelect}
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Create Group Modal */}
      <CreateGroupModal
        isOpen={showCreateGroup}
        onClose={() => setShowCreateGroup(false)}
      />

      {/* Search Modal */}
      <SearchModal
        isOpen={showSearchModal}
        onClose={() => setShowSearchModal(false)}
      />
    </div>
  );
};
