# ใช้ Node.js base image ที่เบา
FROM node:18-alpine

# ตั้ง working directory
WORKDIR /app

# copy package.json และ lock file ก่อน
COPY package*.json ./

# ติดตั้ง dependencies แบบ production
RUN npm install --production

# copy source code ทั้งหมด
COPY . .

# expose port ตาม compose.yml
EXPOSE 3001

# ตั้งค่า environment default
ENV NODE_ENV=production
ENV PORT=3001

# คำสั่งเริ่มต้น
CMD ["node", "server.js"]