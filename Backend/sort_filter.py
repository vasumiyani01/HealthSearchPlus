from collections import deque

class Stack:
    """Manual Stack implementation (LIFO)."""
    def __init__(self):
        self.items = []
    
    def push(self, item):
        self.items.append(item)
    
    def pop(self):
        return self.items.pop() if not self.is_empty() else None
    
    def peek(self):
        return self.items[-1] if not self.is_empty() else None
    
    def is_empty(self):
        return len(self.items) == 0

class Queue:
    """Manual Queue implementation (FIFO) using deque for efficiency."""
    def __init__(self):
        self.items = deque()
    
    def enqueue(self, item):
        self.items.append(item)
    
    def dequeue(self):
        return self.items.popleft() if not self.is_empty() else None
    
    def is_empty(self):
        return len(self.items) == 0

class Node:
    """A Node for the Linked List implementation."""
    def __init__(self, data):
        self.data = data
        self.next = None

class LinkedList:
    """A simple Linked List for demonstration of traversal/filtering."""
    def __init__(self):
        self.head = None

    def append(self, data):
        new_node = Node(data)
        if not self.head:
            self.head = new_node
            return
        last = self.head
        while last.next:
            last = last.next
        last.next = new_node

    def to_list(self):
        """Convert back to a Python list (Array)."""
        result = []
        current = self.head
        while current:
            result.append(current.data)
            current = current.next
        return result

    @classmethod
    def from_list(cls, data_list):
        ll = cls()
        for item in data_list:
            ll.append(item)
        return ll

def quick_sort_medicines(arr, sort_key='name', reverse=False):
    """
    Manual Quick Sort implementation for sorting the medicine list (Array).
    demonstrates Array manipulation.
    """
    if len(arr) <= 1:
        return arr
    
    pivot = arr[len(arr) // 2]
    pivot_val = pivot.get(sort_key, '')
    
    # Handle potentially None values or different types
    if pivot_val is None: pivot_val = ''
    if isinstance(pivot_val, str): pivot_val = pivot_val.lower()

    left = []
    middle = []
    right = []

    for x in arr:
        val = x.get(sort_key, '')
        if val is None: val = ''
        if isinstance(val, str): val = val.lower()

        if val < pivot_val:
            left.append(x)
        elif val == pivot_val:
            middle.append(x)
        else:
            right.append(x)

    if reverse:
        return quick_sort_medicines(right, sort_key, reverse) + middle + quick_sort_medicines(left, sort_key, reverse)
    else:
        return quick_sort_medicines(left, sort_key, reverse) + middle + quick_sort_medicines(right, sort_key, reverse)

def filter_data(data_list, filter_criteria):
    """
    Filters a list (Array) based on criteria.
    Criteria is a dict like {'category': 'Syrup', 'prescription_required': 1}
    """
    # Using a Stack-like approach for processing if needed, 
    # but standard list comprehension is the most 'Array-native' way in Python.
    filtered = []
    for item in data_list:
        match = True
        for key, value in filter_criteria.items():
            if value == 'all' or value is None:
                continue
            if item.get(key) != value:
                match = False
                break
        if match:
            filtered.append(item)
    return filtered

def process_inventory(medicines, sort_by='name', filters=None):
    """
    High-level function using the above structures.
    1. Converts list to LinkedList for demonstration traversal.
    2. Filters the data.
    3. Sorts using QuickSort.
    """
    # 1. LinkedList Demo (Traversal for filtering)
    ll = LinkedList.from_list(medicines)
    
    # Simple search/filter via LinkedList traversal
    current = ll.head
    filtered_list = []
    while current:
        item = current.data
        is_match = True
        if filters:
            for k, v in filters.items():
                if v != 'all' and item.get(k) != v:
                    is_match = False
                    break
        if is_match:
            filtered_list.append(item)
        current = current.next

    # 2. Sort using QuickSort (Array based)
    reverse = False
    sort_key = sort_by
    if sort_by == 'za':
        sort_key = 'name'
        reverse = True
    elif sort_by == 'az':
        sort_key = 'name'
    elif sort_by == 'stock-desc':
        sort_key = 'stock' # In dashboard data this is 'stock'
        reverse = True
    elif sort_by == 'stock-asc':
        sort_key = 'stock'

    sorted_result = quick_sort_medicines(filtered_list, sort_key=sort_key, reverse=reverse)
    return sorted_result
